// ArmorTherm FB Copilot — SidePanel Controller (MV3, strict async/await, zero inline JS)

const $ = (id) => document.getElementById(id);

const state = {
  serverUrl: 'http://localhost:3000',
  extToken: '',
  syncedLeadId: null,
  variants: [],
  activeVariantIdx: 0,
  recentPost: '',
  whatsappRaw: '',
};

function showFeedback(el, message, type = 'ok') {
  el.textContent = message;
  el.className = `feedback ${type}`;
}

function hideFeedback(el) {
  el.className = 'feedback hidden';
}

function setBadge(text, variant = 'neutral') {
  const badge = $('dedupeBadge');
  badge.textContent = text;
  badge.className = `badge badge-${variant}`;
}

async function loadConfig() {
  const stored = await chrome.storage.local.get(['serverUrl', 'extToken']);
  if (stored.serverUrl) state.serverUrl = stored.serverUrl;
  if (stored.extToken) state.extToken = stored.extToken;
  $('serverUrl').value = state.serverUrl;
  $('extToken').value = state.extToken;

  if (!state.extToken) {
    $('configPanel').classList.remove('hidden');
  }
}

async function saveConfig() {
  const rawUrl = $('serverUrl').value.trim().replace(/\/+$/, '');
  const rawToken = $('extToken').value.trim();

  if (!rawUrl || !rawToken) {
    $('configStatus').textContent = '请填写完整的独立站地址和 Extension Sync Token。';
    return;
  }

  state.serverUrl = rawUrl;
  state.extToken = rawToken;
  await chrome.storage.local.set({ serverUrl: rawUrl, extToken: rawToken });
  $('configStatus').textContent = '配置已保存！正在验证连接...';

  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/import?companyName=__ping__`, {
      headers: { 'x-armortherm-token': state.extToken },
    });
    if (resp.ok) {
      $('configStatus').textContent = '连接验证成功！已对接 ArmorTherm 后台。';
      setTimeout(() => $('configPanel').classList.add('hidden'), 1200);
    } else {
      $('configStatus').textContent = `鉴权失败 (HTTP ${resp.status})，请检查 Token 是否正确。`;
    }
  } catch (err) {
    $('configStatus').textContent = `无法连接服务器：${err.message}`;
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

async function sendTabMessageSafe(tabId, payload) {
  try {
    return await chrome.tabs.sendMessage(tabId, payload);
  } catch {
    // Tab might have been opened before extension install — inject content script cleanly
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
    return await chrome.tabs.sendMessage(tabId, payload);
  }
}

async function checkDuplicateInCrm(fbUrl, companyName) {
  if (!state.extToken || !state.serverUrl) return;
  try {
    const params = new URLSearchParams();
    if (fbUrl) params.append('fbUrl', fbUrl);
    if (companyName) params.append('companyName', companyName);

    const resp = await fetch(`${state.serverUrl}/api/leads/import?${params.toString()}`, {
      headers: { 'x-armortherm-token': state.extToken },
    });
    if (!resp.ok) return;
    const data = await resp.json();
    if (data.exists && data.lead) {
      state.syncedLeadId = data.lead.id;
      setBadge('CRM 已存在（防撞单）', 'warn');
    } else {
      state.syncedLeadId = null;
      setBadge('新商机 · 未入库', 'success');
    }
  } catch {
    // non-fatal lookup error
  }
}

async function handleExtractCurrentPage() {
  hideFeedback($('syncFeedback'));
  const btn = $('btnExtract');
  btn.disabled = true;
  btn.textContent = '正在读取当前页面公开信息...';

  try {
    const tab = await getActiveTab();
    if (!tab || !tab.id) {
      throw new Error('未检测到当前活动标签页。');
    }
    if (!tab.url || (!tab.url.includes('facebook.com') && !tab.url.includes('messenger.com'))) {
      throw new Error('请先切换到 Facebook 商业主页、群组或 Messenger 页面再点击扫描。');
    }

    const res = await sendTabMessageSafe(tab.id, { type: 'EXTRACT_PAGE_LEAD' });
    if (!res?.ok || !res.data) {
      throw new Error(res?.error || '未能解析当前页内容，请刷新 Facebook 页面后重试。');
    }

    const d = res.data;
    $('companyName').value = d.companyName || '';
    $('industry').value = d.industry || '';
    $('email').value = d.email || '';
    $('phone').value = d.phone || '';
    $('website').value = d.website || '';
    $('facebookUrl').value = d.facebookUrl || tab.url.split('?')[0];
    $('bio').value = [d.bio, d.recentPost].filter(Boolean).join('\n');
    state.recentPost = d.recentPost || '';
    state.whatsappRaw = d.whatsapp || d.phone || '';

    await checkDuplicateInCrm($('facebookUrl').value, $('companyName').value);
    showFeedback($('syncFeedback'), '公开商机字段已提取，请核对后点击「同步入库」或直接「生成破冰」。', 'ok');
  } catch (err) {
    showFeedback($('syncFeedback'), err.message || '提取失败', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '扫描当前 Facebook 页面公开信息';
  }
}

async function handleSyncLead() {
  hideFeedback($('syncFeedback'));
  if (!state.extToken) {
    $('configPanel').classList.remove('hidden');
    showFeedback($('syncFeedback'), '请先填写并保存 ArmorTherm Extension Token。', 'err');
    return;
  }

  const companyName = $('companyName').value.trim();
  if (!companyName) {
    showFeedback($('syncFeedback'), '请先扫描页面或填写公司/主页名称。', 'err');
    return;
  }

  const btn = $('btnSyncLead');
  btn.disabled = true;
  btn.textContent = '同步入库中...';

  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armortherm-token': state.extToken,
      },
      body: JSON.stringify({
        companyName,
        industry: $('industry').value.trim(),
        region: $('region').value.trim(),
        email: $('email').value.trim(),
        phone: $('phone').value.trim(),
        whatsapp: state.whatsappRaw || $('phone').value.trim(),
        website: $('website').value.trim(),
        facebookUrl: $('facebookUrl').value.trim(),
        bio: $('bio').value.trim(),
        recentPost: state.recentPost,
        enrichFromWebsite: $('enrichWebsite').checked,
        source: 'FACEBOOK_EXTENSION',
      }),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || `同步失败 (HTTP ${resp.status})`);
    }

    state.syncedLeadId = data.lead?.id || null;
    if (data.lead?.email && !$('email').value) {
      $('email').value = data.lead.email;
    }

    const score = data.socialMeta?.icpScore;
    setBadge(data.action === 'updated' ? '已更新同步' : '已入库 CRM', 'success');
    showFeedback(
      $('syncFeedback'),
      `${data.action === 'updated' ? '已更新现有客户记录' : '新线索已成功入库 ArmorTherm'}！${score ? ` 初始 ICP 意向分：${score}/100` : ''}`,
      'ok'
    );
  } catch (err) {
    showFeedback($('syncFeedback'), err.message || '同步失败', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '同步入库 ArmorTherm';
  }
}

function switchTab(tabName) {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-content').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

function renderVariant(idx) {
  state.activeVariantIdx = idx;
  const variant = state.variants[idx];
  if (!variant) return;

  document.querySelectorAll('.angle-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === idx);
  });

  const isEmail = $('outreachChannel').value === 'email';
  $('subjectField').classList.toggle('hidden', !isEmail);
  $('icebreakerSubject').value = variant.subject || '';
  $('icebreakerText').value = variant.message || '';
}

async function handleGenerateIcebreaker() {
  hideFeedback($('icebreakerFeedback'));
  if (!state.extToken) {
    $('configPanel').classList.remove('hidden');
    showFeedback($('icebreakerFeedback'), '请先配置并保存 ArmorTherm Extension Token。', 'err');
    return;
  }

  const companyName = $('companyName').value.trim();
  if (!companyName) {
    switchTab('capture');
    showFeedback($('syncFeedback'), '请先扫描或输入目标公司名称，再生成 AI 破冰话术。', 'err');
    return;
  }

  const btn = $('btnGenerateIcebreaker');
  btn.disabled = true;
  btn.textContent = 'AI 正在生成 3 套破冰话术...';

  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/icebreaker`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armortherm-token': state.extToken,
      },
      body: JSON.stringify({
        leadId: state.syncedLeadId || undefined,
        companyName,
        industry: $('industry').value.trim(),
        region: $('region').value.trim(),
        bio: $('bio').value.trim(),
        recentPost: state.recentPost,
        website: $('website').value.trim(),
        email: $('email').value.trim(),
        phone: $('phone').value.trim(),
        channel: $('outreachChannel').value,
        language: $('outreachLang').value,
      }),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || `AI 生成失败 (HTTP ${resp.status})`);
    }

    // Render ICP Card
    $('icpScoreVal').textContent = String(data.icpScore ?? '--');
    const tierBadge = $('icpTierBadge');
    tierBadge.textContent =
      data.icpTier === 'HIGH' ? '高意向重点' : data.icpTier === 'MEDIUM' ? '中意向潜客' : '待验证';
    tierBadge.className = `badge ${data.icpTier === 'HIGH' ? 'badge-success' : 'badge-warn'}`;
    $('icpReason').textContent = data.qualificationReason || '';

    const tagsEl = $('matchedProducts');
    tagsEl.innerHTML = '';
    (data.matchedProducts || []).forEach((prod) => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = prod;
      tagsEl.appendChild(span);
    });
    $('icpCard').classList.remove('hidden');

    // Render Variants
    state.variants = data.variants || [];
    const angleTabsEl = $('angleTabs');
    angleTabsEl.innerHTML = '';
    const shortLabels = ['技术标准', '40HQ降本', '免费样盒'];
    state.variants.forEach((v, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `angle-btn ${idx === 0 ? 'active' : ''}`;
      b.textContent = shortLabels[idx] || v.label;
      b.addEventListener('click', () => renderVariant(idx));
      angleTabsEl.appendChild(b);
    });

    $('variantsCard').classList.remove('hidden');
    renderVariant(0);
  } catch (err) {
    showFeedback($('icebreakerFeedback'), err.message || '生成失败', 'err');
    $('variantsCard').classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = '生成 3 套 AI 定制破冰话术 + ICP 评分';
  }
}

async function handleInsertMessenger() {
  const text = $('icebreakerText').value.trim();
  if (!text) return;

  try {
    const tab = await getActiveTab();
    if (!tab || !tab.id) throw new Error('未找到活动标签页。');

    const res = await sendTabMessageSafe(tab.id, {
      type: 'INSERT_MESSENGER_TEXT',
      text,
    });

    if (res?.ok) {
      showFeedback(
        $('icebreakerFeedback'),
        '话术已填入 Messenger 输入框！请核对无误后直接按回车发送。',
        'ok'
      );
    } else {
      await navigator.clipboard.writeText(text);
      showFeedback(
        $('icebreakerFeedback'),
        `${res?.reason || '未检测到输入框'} 已自动复制话术到剪贴板，打开聊天框直接粘贴即可。`,
        'ok'
      );
    }
  } catch (err) {
    await navigator.clipboard.writeText(text);
    showFeedback(
      $('icebreakerFeedback'),
      `当前页不支持直接填入（${err.message}），话术已自动复制到剪贴板！`,
      'ok'
    );
  }
}

function handleOpenWhatsApp() {
  const text = $('icebreakerText').value.trim();
  if (!text) return;
  const digits = ($('phone').value || state.whatsappRaw || '').replace(/\D/g, '');
  const url = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  chrome.tabs.create({ url });
  showFeedback($('icebreakerFeedback'), '已在新标签页拉起 WhatsApp 预填破冰对话。', 'ok');
}

async function handleCopyIcebreaker() {
  const text = $('icebreakerText').value.trim();
  if (!text) return;
  await navigator.clipboard.writeText(text);
  showFeedback($('icebreakerFeedback'), '破冰话术已复制到剪贴板！', 'ok');
}

// Event bindings
document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();

  $('btnToggleConfig').addEventListener('click', () => {
    $('configPanel').classList.toggle('hidden');
  });
  $('btnSaveConfig').addEventListener('click', saveConfig);
  $('btnExtract').addEventListener('click', handleExtractCurrentPage);
  $('btnSyncLead').addEventListener('click', handleSyncLead);
  $('btnGoIcebreaker').addEventListener('click', () => {
    switchTab('icebreaker');
    if (state.variants.length === 0 && $('companyName').value.trim()) {
      handleGenerateIcebreaker();
    }
  });
  $('btnGenerateIcebreaker').addEventListener('click', handleGenerateIcebreaker);
  $('btnInsertMessenger').addEventListener('click', handleInsertMessenger);
  $('btnOpenWhatsApp').addEventListener('click', handleOpenWhatsApp);
  $('btnCopyIcebreaker').addEventListener('click', handleCopyIcebreaker);

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
});
