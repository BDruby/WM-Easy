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
  // Search SERP / FB Pages batch capture state
  searchBatchLeads: [],
  selectedSearchBatchIds: new Set(),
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

function updateSearchBatchButton() {
  const count = state.selectedSearchBatchIds.size;
  const btn = $('btnImportSearchBatch');
  if (btn) {
    btn.textContent = `一键批量入库 ArmorTherm（已选 ${count} 家）`;
    btn.disabled = count === 0;
  }
}

function renderSearchBatchList() {
  const listEl = $('searchBatchList');
  if (!listEl) return;
  listEl.innerHTML = '';
  $('searchBatchSummary').textContent = `已从搜索页提取 ${state.searchBatchLeads.length} 个 FB 商业主页`;

  state.searchBatchLeads.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'comment-item buyer';

    const head = document.createElement('div');
    head.className = 'comment-head';

    const left = document.createElement('label');
    left.className = 'comment-author';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.selectedSearchBatchIds.has(item.id);
    cb.addEventListener('change', () => {
      if (cb.checked) state.selectedSearchBatchIds.add(item.id);
      else state.selectedSearchBatchIds.delete(item.id);
      updateSearchBatchButton();
    });
    const nameSpan = document.createElement('span');
    nameSpan.textContent = item.authorName;
    left.appendChild(cb);
    left.appendChild(nameSpan);

    const badge = document.createElement('span');
    badge.className = `badge ${item.email || item.phone ? 'badge-success' : 'badge-neutral'}`;
    badge.textContent = item.email || item.phone ? '含联系方式' : 'FB 主页';

    head.appendChild(left);
    head.appendChild(badge);
    card.appendChild(head);

    if (item.commentText) {
      const bodyEl = document.createElement('div');
      bodyEl.className = 'comment-body';
      bodyEl.textContent = item.commentText.slice(0, 140);
      card.appendChild(bodyEl);
    }

    listEl.appendChild(card);
  });

  updateSearchBatchButton();
}

async function handleExtractSearchBatch() {
  hideFeedback($('syncFeedback'));
  const btn = $('btnExtractSearchBatch');
  btn.disabled = true;
  btn.textContent = '正在扫描当前搜索页全部主页...';

  try {
    const tab = await getActiveTab();
    if (!tab || !tab.id) throw new Error('未检测到当前活动标签页。');
    if (
      !tab.url ||
      (!tab.url.includes('google.') && !tab.url.includes('facebook.com'))
    ) {
      throw new Error('请先打开 Google 搜索结果页（site:facebook.com ...）或 Facebook 专页搜索页，再点击此按钮。');
    }

    const res = await sendTabMessageSafe(tab.id, { type: 'EXTRACT_SEARCH_FB_PAGES' });
    if (!res?.ok || !res.data) {
      throw new Error(res?.error || '未能识别当前搜索页结构，请刷新页面后重试。');
    }

    const list = res.data.results || [];
    if (list.length === 0) {
      throw new Error('当前页未发现可识别的 Facebook 商业主页链接，请向下滚动加载更多结果后重试。');
    }

    state.searchBatchLeads = list.map((item, idx) => ({
      id: `sr-${idx}-${Date.now()}`,
      authorName: item.authorName,
      profileUrl: item.profileUrl,
      commentText: item.commentText || '',
      email: item.email || '',
      phone: item.phone || '',
      whatsapp: item.phone || '',
      intentType: 'FB_SEARCH_PAGE',
      intentScore: item.email || item.phone ? 86 : 74,
      extractedNeed: 'Google / Facebook 搜索结果页免 Key 批量发现',
      matchedProduct: 'Thermal Insulation & HVAC B2B Prospect',
    }));
    state.selectedSearchBatchIds = new Set(state.searchBatchLeads.map((x) => x.id));

    $('searchBatchCard').classList.remove('hidden');
    renderSearchBatchList();
    showFeedback(
      $('syncFeedback'),
      `已从当前搜索页免 Key 批量抓取 ${list.length} 个 FB 商业主页，点击「一键批量入库」即可同步到后台！`,
      'ok'
    );
  } catch (err) {
    showFeedback($('syncFeedback'), err.message || '批量提取失败', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '批量提取当前 Google / FB 搜索页全部主页（免 Key）';
  }
}

async function handleImportSearchBatch() {
  if (!state.extToken) {
    $('configPanel').classList.remove('hidden');
    showFeedback($('syncFeedback'), '请先配置并保存 ArmorTherm Extension Token。', 'err');
    return;
  }
  const picked = state.searchBatchLeads.filter((x) => state.selectedSearchBatchIds.has(x.id));
  if (picked.length === 0) return;

  const btn = $('btnImportSearchBatch');
  btn.disabled = true;
  btn.textContent = '正在批量入库中...';

  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/import-batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armortherm-token': state.extToken,
      },
      body: JSON.stringify({
        source: 'FACEBOOK_PUBLIC',
        competitorName: 'Chrome 搜索页免 Key 直采',
        region: $('searchBatchRegion').value.trim() || $('region').value.trim() || 'Global',
        leads: picked,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || `入库失败 (HTTP ${resp.status})`);

    showFeedback(
      $('syncFeedback'),
      data.message || `已批量入库 ${picked.length} 家 FB 商业主页！`,
      'ok'
    );
  } catch (err) {
    showFeedback($('syncFeedback'), err.message || '批量入库失败', 'err');
  } finally {
    updateSearchBatchButton();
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

  const withContact = state.analyzedComments.filter((c) => c.email || c.phone).length;
  $('commentSummary').textContent = `全量提取 ${state.analyzedComments.length} 人 · 含邮箱/电话 ${withContact} 人`;

  state.analyzedComments.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'comment-item buyer';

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
    badge.className = `badge ${item.email || item.phone ? 'badge-success' : 'badge-neutral'}`;
    badge.textContent = item.email || item.phone ? '含联系方式' : 'FB 主页私信';

    head.appendChild(left);
    head.appendChild(badge);
    card.appendChild(head);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'comment-body';
    bodyEl.textContent = `“${item.commentText}”`;
    card.appendChild(bodyEl);

    const actions = document.createElement('div');
    actions.className = 'comment-actions';

    const contactText = document.createElement('span');
    contactText.className = 'muted';
    contactText.textContent = [item.email, item.phone].filter(Boolean).join(' · ') || '可直达 Messenger';
    actions.appendChild(contactText);

    const iceBtn = document.createElement('button');
    iceBtn.type = 'button';
    iceBtn.className = 'mini-link';
    iceBtn.textContent = '直达私信破冰 →';
    iceBtn.addEventListener('click', () => {
      $('companyName').value = item.authorName;
      $('facebookUrl').value = item.profileUrl || '';
      $('email').value = item.email || '';
      $('phone').value = item.phone || '';
      $('bio').value = item.commentText || '';
      switchTab('icebreaker');
      if (typeof applySelectedTemplate === 'function') {
        applySelectedTemplate();
      }
      showFeedback(
        $('icebreakerFeedback'),
        `已为「${item.authorName}」秒填复用破冰模板，可直接打开对方 Messenger 私信发送！`,
        'ok'
      );
    });
    actions.appendChild(iceBtn);

    card.appendChild(actions);
    listEl.appendChild(card);
  });

  updateBatchImportButton();
}

async function handleScanPostComments() {
  hideFeedback($('commentFeedback'));

  const btn = $('btnScanComments');
  btn.disabled = true;
  btn.textContent = '正在全量提取评论区...';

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

    // Zero filtering: keep 100% of extracted commenters, all pre-selected for 1-click batch import
    const productLineLabel =
      $('commentProductLine').options[$('commentProductLine').selectedIndex]?.text || 'Thermal Insulation';

    state.analyzedComments = rawComments.map((c, idx) => ({
      id: `cmt-${idx}-${Date.now()}`,
      authorName: c.authorName,
      profileUrl: c.profileUrl || '',
      commentText: c.commentText || '',
      email: c.email || '',
      phone: c.phone || '',
      whatsapp: c.phone || '',
      isBuyer: true,
      intentType: 'COMMENT_PROSPECT',
      intentScore: c.email || c.phone ? 85 : 75,
      extractedNeed: `同行「${state.competitorName}」评论区全量截流`,
      matchedProduct: productLineLabel,
    }));

    state.selectedCommentIds = new Set(state.analyzedComments.map((c) => c.id));

    $('commentResultsCard').classList.remove('hidden');
    renderAnalyzedComments();
    showFeedback(
      $('commentFeedback'),
      `已从「${state.competitorName}」评论区全量提取 ${rawComments.length} 位评论人（零过滤、已全部勾选），点击下方按钮即可一键批量入库！`,
      'ok'
    );
  } catch (err) {
    showFeedback($('commentFeedback'), err.message || '评论区扫描失败', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '一键扫描当前帖子全部评论人（零过滤）';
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

const BUILTIN_TEMPLATES = [
  {
    id: 'tpl-hvac-rubber',
    shortLabel: 'HVAC橡塑',
    message:
      'Hi {{name}}, we are ArmorTherm, an ISO 9001 & CE direct factory producing BS 476 Class 0 closed-cell rubber foam sheets & HVAC pipe tubes (µ ≥ 10,000 anti-condensation). Happy to share our 2026 TDS datasheet & factory price list or send a free physical sample box to {{region}} — interested?',
  },
  {
    id: 'tpl-building-glasswool',
    shortLabel: '建筑A1棉',
    message:
      'Hello {{name}}, ArmorTherm manufactures Euroclass A1 non-combustible glass wool boards & FSK foil blankets (λ 0.032 W/m·K) with vacuum-compressed 40HQ roll loading that saves up to 50% ocean freight. Would you like our 2026 spec sheet or a free sample swatch box?',
  },
  {
    id: 'tpl-distributor-oem',
    shortLabel: '批发代理',
    message:
      'Hi {{name}}, reaching out from ArmorTherm — direct automated factory for Class A1 Glass Wool, Class 0 Rubber Foam, and Acoustic Panels. We offer OEM private-label packing & mixed 40HQ container loading for distributors in {{region}}. Open to comparing our factory FOB/CIF sheet?',
  },
  {
    id: 'tpl-acoustic-panels',
    shortLabel: '声学吸音',
    message:
      'Hi {{name}}, we manufacture ASTM E84 Class A fabric-wrapped glass wool acoustic panels (NRC 0.90–1.00) with custom fabrics & sizes. Happy to mail our color swatch book and lab test report to {{region}} — where should I send it?',
  },
  {
    id: 'tpl-industrial-valve',
    shortLabel: '阀门保温套',
    message:
      'Hello {{name}}, ArmorTherm builds 3D-tailored removable thermal insulation jackets (up to 1000°C) for steam valves & flanges, reducing heat loss by 90% with a 3–6 month payback. Want a quick spec sheet & ROI estimate?',
  },
  {
    id: 'tpl-comment-fast',
    shortLabel: '评论通用',
    message:
      'Hi {{name}}, we are ArmorTherm, a direct ISO 9001 & CE certified manufacturer of Class A1 Glass Wool, Class 0 Rubber Foam, and Acoustic Insulation with 40HQ vacuum-compressed export shipping. Happy to send our 2026 catalog or arrange a free sample box — what thickness or material do you need?',
  },
];

let activeTemplateId = 'tpl-hvac-rubber';
let loadedTemplates = [...BUILTIN_TEMPLATES];

function applySelectedTemplate(tplId = activeTemplateId) {
  activeTemplateId = tplId;
  const tpl = loadedTemplates.find((t) => t.id === tplId) || loadedTemplates[0];
  if (!tpl) return;

  const company = ($('companyName').value || 'your team').trim();
  const name = company.split(/\s+/)[0] || 'there';
  const region = ($('region').value || $('commentRegion')?.value || 'your market').trim();

  const text = (tpl.message || '')
    .replace(/\{\{name\}\}/gi, name)
    .replace(/\{\{company\}\}/gi, company)
    .replace(/\{\{region\}\}/gi, region === 'Global' ? 'your market' : region);

  $('icebreakerText').value = text;
  document.querySelectorAll('#templatePills .angle-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tplId === tpl.id);
  });
}

function renderTemplatePills() {
  const container = $('templatePills');
  if (!container) return;
  container.innerHTML = '';
  loadedTemplates.slice(0, 6).forEach((tpl) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tplId = tpl.id;
    b.className = `angle-btn ${tpl.id === activeTemplateId ? 'active' : ''}`;
    b.textContent = tpl.shortLabel || (tpl.label || '').slice(0, 6);
    b.addEventListener('click', () => applySelectedTemplate(tpl.id));
    container.appendChild(b);
  });
}

async function syncTemplatesFromServer() {
  if (!state.extToken || !state.serverUrl) return;
  try {
    const resp = await fetch(`${state.serverUrl}/api/leads/templates`, {
      headers: { 'x-armortherm-token': state.extToken },
    });
    if (!resp.ok) return;
    const data = await resp.json();
    if (Array.isArray(data?.templates) && data.templates.length > 0) {
      loadedTemplates = data.templates.map((t) => ({
        ...t,
        shortLabel: (t.label || '').slice(0, 6),
      }));
      renderTemplatePills();
    }
  } catch {
    // keep built-in defaults
  }
}

async function handleOpenDirectMessenger() {
  const text = $('icebreakerText').value.trim();
  if (text) {
    await navigator.clipboard.writeText(text);
  }
  const fbUrl = ($('facebookUrl').value || '').trim();
  let targetUrl = 'https://www.messenger.com/';
  if (fbUrl.includes('facebook.com/')) {
    try {
      const u = new URL(fbUrl);
      if (u.pathname.includes('profile.php') && u.searchParams.get('id')) {
        targetUrl = `https://m.me/${u.searchParams.get('id')}`;
      } else {
        const seg = u.pathname.split('/').filter(Boolean)[0];
        if (seg && seg !== 'groups' && seg !== 'p') {
          targetUrl = `https://m.me/${seg}`;
        } else {
          targetUrl = fbUrl;
        }
      }
    } catch {
      targetUrl = fbUrl;
    }
  }
  chrome.tabs.create({ url: targetUrl });
  showFeedback(
    $('icebreakerFeedback'),
    '话术已复制并直达对方 Messenger 窗口！打开后直接 Ctrl+V / Cmd+V 或点击「一键填入」即可发送。',
    'ok'
  );
}

// Event bindings
document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();
  renderTemplatePills();
  applySelectedTemplate();
  syncTemplatesFromServer();

  $('btnToggleConfig').addEventListener('click', () => {
    $('configPanel').classList.toggle('hidden');
  });
  $('btnSaveConfig').addEventListener('click', async () => {
    await saveConfig();
    await syncTemplatesFromServer();
  });
  $('btnExtract').addEventListener('click', handleExtractCurrentPage);
  $('btnExtractSearchBatch')?.addEventListener('click', handleExtractSearchBatch);
  $('btnImportSearchBatch')?.addEventListener('click', handleImportSearchBatch);
  $('btnToggleSearchBatch')?.addEventListener('click', () => {
    const allSelected = state.searchBatchLeads.every((b) => state.selectedSearchBatchIds.has(b.id));
    state.selectedSearchBatchIds.clear();
    if (!allSelected) {
      state.searchBatchLeads.forEach((b) => state.selectedSearchBatchIds.add(b.id));
    }
    renderSearchBatchList();
  });
  $('btnSyncLead').addEventListener('click', handleSyncLead);
  $('btnGoIcebreaker').addEventListener('click', () => {
    switchTab('icebreaker');
    applySelectedTemplate();
  });
  $('btnGenerateIcebreaker').addEventListener('click', handleGenerateIcebreaker);
  $('btnInsertMessenger').addEventListener('click', handleInsertMessenger);
  $('btnOpenDirectMessenger').addEventListener('click', handleOpenDirectMessenger);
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
