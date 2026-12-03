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
  // Competitor comment batch state
  competitorName: '',
  competitorUrl: '',
  analyzedComments: [],
  selectedCommentIds: new Set(),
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

const INTENT_ZH = {
  DISTRIBUTOR: '找代理/大宗',
  PROJECT_RFQ: '工程招标',
  PRICE_INQUIRY: '直接询价',
  CATALOG_SAMPLE: '要目录/样盒',
  TECHNICAL_ASK: '技术咨询',
  IGNORE: '已过滤水军',
};

function updateBatchImportButton() {
  const count = state.selectedCommentIds.size;
  const btn = $('btnBatchImportComments');
  btn.textContent = `一键批量采集入库 ArmorTherm（已选 ${count} 人）`;
  btn.disabled = count === 0;
}

function renderAnalyzedComments() {
  const listEl = $('commentList');
  listEl.innerHTML = '';

  const buyerCount = state.analyzedComments.filter((c) => c.isBuyer).length;
  $('commentSummary').textContent = `共 ${state.analyzedComments.length} 条 · 高意向买家 ${buyerCount} 位`;

  state.analyzedComments.forEach((item) => {
    const card = document.createElement('div');
    card.className = `comment-item ${item.isBuyer ? 'buyer' : 'ignored'}`;

    const head = document.createElement('div');
    head.className = 'comment-head';

    const left = document.createElement('label');
    left.className = 'comment-author';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.selectedCommentIds.has(item.id);
    cb.addEventListener('change', () => {
      if (cb.checked) state.selectedCommentIds.add(item.id);
      else state.selectedCommentIds.delete(item.id);
      updateBatchImportButton();
    });
    const nameSpan = document.createElement('span');
    nameSpan.textContent = item.authorName;
    left.appendChild(cb);
    left.appendChild(nameSpan);

    const badge = document.createElement('span');
    badge.className = `badge ${item.isBuyer ? 'badge-success' : 'badge-neutral'}`;
    badge.textContent = `${INTENT_ZH[item.intentType] || item.intentType} · ${item.intentScore}分`;

    head.appendChild(left);
    head.appendChild(badge);
    card.appendChild(head);

    if (item.extractedNeed) {
      const needEl = document.createElement('div');
      needEl.className = 'comment-need';
      needEl.textContent = item.extractedNeed;
      card.appendChild(needEl);
    }

    const bodyEl = document.createElement('div');
    bodyEl.className = 'comment-body';
    bodyEl.textContent = `“${item.commentText}”`;
    card.appendChild(bodyEl);

    const actions = document.createElement('div');
    actions.className = 'comment-actions';

    const contactText = document.createElement('span');
    contactText.className = 'muted';
    contactText.textContent = [item.email, item.phone].filter(Boolean).join(' · ') || 'FB 私信可触达';
    actions.appendChild(contactText);

    if (item.isBuyer) {
      const iceBtn = document.createElement('button');
      iceBtn.type = 'button';
      iceBtn.className = 'mini-link';
      iceBtn.textContent = '填入破冰话术 →';
      iceBtn.addEventListener('click', () => {
        $('companyName').value = item.authorName;
        $('facebookUrl').value = item.profileUrl || '';
        $('email').value = item.email || '';
        $('phone').value = item.phone || '';
        $('bio').value = item.commentText || '';
        $('icebreakerText').value = item.suggestedIcebreaker || '';
        $('variantsCard').classList.remove('hidden');
        switchTab('icebreaker');
        showFeedback(
          $('icebreakerFeedback'),
          `已载入「${item.authorName}」专属破冰语，打开对方聊天框即可一键填入发送！`,
          'ok'
        );
      });
      actions.appendChild(iceBtn);
    }

    card.appendChild(actions);
    listEl.appendChild(card);
  });

  updateBatchImportButton();
}

async function handleScanPostComments() {
  hideFeedback($('commentFeedback'));
  if (!state.extToken) {
    $('configPanel').classList.remove('hidden');
    showFeedback($('commentFeedback'), '请先配置并保存 ArmorTherm Extension Token。', 'err');
    return;
  }

  const btn = $('btnScanComments');
  btn.disabled = true;
  btn.textContent = '正在扫描评论区并调用 AI 识别意向...';

  try {
    const tab = await getActiveTab();
    if (!tab || !tab.id) throw new Error('未找到活动标签页。');
    if (!tab.url || !tab.url.includes('facebook.com')) {
      throw new Error('请先在 Facebook 打开同行帖子并展开评论区，再点击扫描。');
    }

    const extracted = await sendTabMessageSafe(tab.id, { type: 'EXTRACT_POST_COMMENTS' });
    if (!extracted?.ok || !extracted.data) {
      throw new Error(extracted?.error || '评论区提取失败，请展开评论区后重试。');
    }

    const rawComments = extracted.data.comments || [];
    if (rawComments.length === 0) {
      throw new Error('当前可见区域未检测到公开评论，请先点击帖子下方的「查看全部评论」展开后再扫描。');
    }

    state.competitorName = extracted.data.competitorName || 'Competitor Post';
    state.competitorUrl = extracted.data.competitorUrl || tab.url.split('?')[0];

    const resp = await fetch(`${state.serverUrl}/api/leads/comment-analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armortherm-token': state.extToken,
      },
      body: JSON.stringify({
        competitorName: state.competitorName,
        productLine: $('commentProductLine').value,
        comments: rawComments,
      }),
    });

    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || `AI 分析失败 (HTTP ${resp.status})`);

    state.analyzedComments = data.analyzed || [];
    state.selectedCommentIds = new Set(
      state.analyzedComments.filter((c) => c.isBuyer).map((c) => c.id)
    );

    $('commentResultsCard').classList.remove('hidden');
    renderAnalyzedComments();
    showFeedback(
      $('commentFeedback'),
      `扫描「${state.competitorName}」评论区完成：提取 ${rawComments.length} 条，AI 精准筛出 ${data.buyerCount} 位高意向买家（已自动勾选）。`,
      'ok'
    );
  } catch (err) {
    showFeedback($('commentFeedback'), err.message || '评论区扫描失败', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '扫描当前帖子评论区并 AI 智能洗客';
  }
}

async function handleBatchImportComments() {
  const picked = state.analyzedComments.filter((c) => state.selectedCommentIds.has(c.id));
  if (picked.length === 0) return;

  const btn = $('btnBatchImportComments');
  btn.disabled = true;
  btn.textContent = '正在批量去重入库...';

  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/import-batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armortherm-token': state.extToken,
      },
      body: JSON.stringify({
        competitorName: state.competitorName,
        competitorUrl: state.competitorUrl,
        region: $('commentRegion').value.trim() || 'Global',
        leads: picked,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || `入库失败 (HTTP ${resp.status})`);

    showFeedback($('commentFeedback'), data.message || `已批量入库 ${picked.length} 位买家！`, 'ok');
  } catch (err) {
    showFeedback($('commentFeedback'), err.message || '批量入库失败', 'err');
  } finally {
    updateBatchImportButton();
  }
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

  $('btnScanComments').addEventListener('click', handleScanPostComments);
  $('btnBatchImportComments').addEventListener('click', handleBatchImportComments);
  $('btnToggleAllBuyers').addEventListener('click', () => {
    const buyers = state.analyzedComments.filter((c) => c.isBuyer);
    const allSelected = buyers.every((b) => state.selectedCommentIds.has(b.id));
    state.selectedCommentIds.clear();
    if (!allSelected) {
      buyers.forEach((b) => state.selectedCommentIds.add(b.id));
    }
    renderAnalyzedComments();
  });

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
});
