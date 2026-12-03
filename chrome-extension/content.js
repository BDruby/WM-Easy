// ArmorTherm FB Copilot — Read-Only Public Page Extractor & Human-Confirmed Composer Helper
// Runs ONLY when explicitly triggered by the user clicking a button in the SidePanel.

(() => {
  if (window.__ARMORTHERM_FB_COPILOT_LOADED__) return;
  window.__ARMORTHERM_FB_COPILOT_LOADED__ = true;

  const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const PHONE_REGEX = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/g;

  function unwrapFacebookRedirect(rawHref) {
    if (!rawHref) return '';
    try {
      const u = new URL(rawHref, window.location.origin);
      if (u.hostname.includes('l.facebook.com') || u.hostname.includes('lm.facebook.com')) {
        const target = u.searchParams.get('u');
        if (target) return decodeURIComponent(target);
      }
      return u.href;
    } catch {
      return rawHref;
    }
  }

  function isValidExternalWebsite(url) {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    try {
      const host = new URL(url).hostname.toLowerCase();
      const blocked = [
        'facebook.com',
        'fb.com',
        'fbcdn.net',
        'messenger.com',
        'instagram.com',
        'whatsapp.com',
        'wa.me',
        'meta.com',
        'google.com',
      ];
      return !blocked.some((b) => host === b || host.endsWith(`.${b}`));
    } catch {
      return false;
    }
  }

  function pickBestCompanyName() {
    // 1. Primary visible H1 inside main role
    const main = document.querySelector('[role="main"]') || document.body;
    const h1s = Array.from(main.querySelectorAll('h1'));
    for (const h1 of h1s) {
      const text = (h1.innerText || '').trim().replace(/\s+/g, ' ');
      if (text && text.length >= 2 && text.length <= 120 && !/^notifications?$/i.test(text)) {
        return text;
      }
    }

    // 2. Fallback to og:title or document.title
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
    const candidate = (ogTitle || document.title || '')
      .replace(/^\(\d+\)\s*/, '')
      .replace(/\s*\|\s*Facebook.*$/i, '')
      .replace(/\s*-\s*Facebook.*$/i, '')
      .trim();
    return candidate;
  }

  function extractPublicLeadFromPage() {
    const main = document.querySelector('[role="main"]') || document.body;
    const visibleText = (main.innerText || '').slice(0, 15000);
    const links = Array.from(main.querySelectorAll('a[href]'));

    let email = '';
    let whatsapp = '';
    let phone = '';
    let website = '';

    // Check links for mailto, tel, wa.me, external website
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      if (!email && href.toLowerCase().startsWith('mailto:')) {
        email = href.replace(/^mailto:/i, '').split('?')[0].trim();
      }
      if (!phone && href.toLowerCase().startsWith('tel:')) {
        phone = href.replace(/^tel:/i, '').trim();
      }
      const unwrapped = unwrapFacebookRedirect(href);
      if (!whatsapp && /(wa\.me|api\.whatsapp\.com)/i.test(unwrapped)) {
        const digits = unwrapped.replace(/[^\d]/g, '');
        if (digits.length >= 8) whatsapp = `+${digits}`;
      }
      if (!website && isValidExternalWebsite(unwrapped)) {
        website = unwrapped.split('?fbclid=')[0];
      }
    }

    // Fallback regex on visible page text
    if (!email) {
      const emailMatches = visibleText.match(EMAIL_REGEX) || [];
      for (const m of emailMatches) {
        const lower = m.toLowerCase();
        if (!lower.endsWith('.png') && !lower.endsWith('.jpg') && !lower.includes('facebook.com')) {
          email = lower;
          break;
        }
      }
    }

    if (!phone) {
      const phoneMatches = visibleText.match(PHONE_REGEX) || [];
      for (const p of phoneMatches) {
        const digits = p.replace(/\D/g, '');
        if (digits.length >= 9 && digits.length <= 15) {
          phone = p.trim();
          break;
        }
      }
    }

    // Extract concise intro / bio & recent post snippet from visible paragraphs
    const lines = visibleText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length >= 18 && l.length <= 320)
      .filter(
        (l) =>
          !/^(like|comment|share|follow|message|photos|videos|reels|about|posts|mentions|reviews|followers|following)$/i.test(
            l
          )
      );

    const uniqueLines = Array.from(new Set(lines));
    const bio = uniqueLines.slice(0, 3).join(' · ').slice(0, 420);
    const recentPost = uniqueLines.slice(3, 6).join(' · ').slice(0, 420);

    // Heuristic industry/category detection from page lines
    const categoryMatch = uniqueLines.find((l) =>
      /hvac|insulation|contractor|construction|engineering|building|industrial|mep|supplier|manufacturer|acoustic|roofing/i.test(
        l
      )
    );

    return {
      companyName: pickBestCompanyName(),
      facebookUrl: window.location.href.split('?')[0],
      email,
      phone: phone || whatsapp,
      whatsapp,
      website,
      industry: categoryMatch ? categoryMatch.slice(0, 80) : '',
      bio,
      recentPost,
    };
  }

  function findActiveComposer() {
    const candidates = Array.from(
      document.querySelectorAll(
        'div[contenteditable="true"][role="textbox"], div[contenteditable="true"][aria-label*="Message"], div[contenteditable="true"][aria-label*="消息"], div[contenteditable="true"][aria-label*="Aa"]'
      )
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 40 && rect.height > 16;
    });

    if (candidates.length === 0) return null;
    // Prefer focused element or the last visible chat composer on screen
    const focused = candidates.find((el) => el === document.activeElement || el.contains(document.activeElement));
    return focused || candidates[candidates.length - 1];
  }

  function insertTextIntoComposer(text) {
    const box = findActiveComposer();
    if (!box) {
      return {
        ok: false,
        reason: '未检测到打开的 Messenger 输入框，请先点击对方主页的「发消息」按钮打开聊天窗口。',
      };
    }

    box.focus();
    // Place caret at end
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(box);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    // Use execCommand('insertText') so Lexical / Draft.js editors register the input cleanly
    const inserted = document.execCommand('insertText', false, text);
    if (!inserted) {
      box.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertText',
          data: text,
          bubbles: true,
          cancelable: true,
        })
      );
      box.textContent = text;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }

    return { ok: true };
  }

  function extractVisiblePostComments() {
    const competitorName = pickBestCompanyName();
    const competitorUrl = window.location.href.split('?')[0];

    // Prefer open post modal/dialog if present, otherwise scan main feed
    const root =
      document.querySelector('[role="dialog"]') ||
      document.querySelector('[role="main"]') ||
      document.body;

    // Facebook marks comment blocks as role="article" with aria-label containing Comment / Reply / 评论 / 回复
    const allArticles = Array.from(root.querySelectorAll('[role="article"]'));
    const commentNodes = allArticles.filter((el) => {
      const label = (el.getAttribute('aria-label') || '').toLowerCase();
      return (
        label.includes('comment') ||
        label.includes('reply') ||
        label.includes('评论') ||
        label.includes('回复') ||
        // Fallback: nested article inside another article is almost always a comment
        Boolean(el.parentElement?.closest('[role="article"]'))
      );
    });

    const comments = [];
    const seenKeys = new Set();

    for (const node of commentNodes) {
      // Find commenter profile link
      const links = Array.from(node.querySelectorAll('a[href]'));
      let authorName = '';
      let profileUrl = '';

      for (const a of links) {
        const href = a.getAttribute('href') || '';
        const text = (a.innerText || '').trim().replace(/\s+/g, ' ');
        if (!text || text.length < 2 || text.length > 60) continue;
        if (/^(like|reply|share|follow|author|top fan|赞|回复|分享|关注|作者|\d+[hmwd])$/i.test(text)) {
          continue;
        }
        if (/\/(hashtag|posts|photos|videos|watch|reel|groups\/[^/]+\/posts)/i.test(href)) {
          continue;
        }
        authorName = text;
        try {
          const u = new URL(href, window.location.origin);
          if (u.pathname.includes('profile.php') && u.searchParams.get('id')) {
            profileUrl = `https://www.facebook.com/profile.php?id=${u.searchParams.get('id')}`;
          } else {
            profileUrl = `${u.origin}${u.pathname}`.replace(/\/+$/, '');
          }
        } catch {
          profileUrl = '';
        }
        break;
      }

      if (!authorName) continue;
      if (competitorName && authorName.toLowerCase() === competitorName.toLowerCase()) continue;

      // Extract comment body text from dir="auto" blocks excluding author name
      const textBlocks = Array.from(node.querySelectorAll('div[dir="auto"], span[dir="auto"]'))
        .map((el) => (el.innerText || '').trim())
        .filter((t) => t.length >= 2 && t !== authorName);

      const commentText = Array.from(new Set(textBlocks)).join(' ').replace(/\s+/g, ' ').trim();
      if (!commentText || commentText.length < 2) continue;

      const dedupeKey = `${authorName.toLowerCase()}::${commentText.slice(0, 60).toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const emailMatches = commentText.match(EMAIL_REGEX) || [];
      const phoneMatches = commentText.match(PHONE_REGEX) || [];
      const email = emailMatches[0] || '';
      const phone =
        phoneMatches.find((p) => {
          const digits = p.replace(/\D/g, '');
          return digits.length >= 8 && digits.length <= 15;
        }) || '';

      comments.push({
        authorName,
        profileUrl,
        commentText: commentText.slice(0, 400),
        email,
        phone,
      });

      if (comments.length >= 35) break;
    }

    return {
      competitorName,
      competitorUrl,
      comments,
    };
  }

  const EXCLUDED_FB_PATHS = new Set([
    'posts',
    'videos',
    'photos',
    'watch',
    'reel',
    'reels',
    'sharer',
    'sharer.php',
    'share.php',
    'login',
    'login.php',
    'help',
    'policies',
    'privacy',
    'marketplace',
    'events',
    'gaming',
    'groups',
    'hashtag',
    'search',
    'dialog',
    'plugins',
    'tr',
    'ads',
    'business',
    'profile.php',
  ]);

  function canonicalizeFbPageUrl(rawHref) {
    if (!rawHref) return '';
    try {
      const u = new URL(rawHref, window.location.origin);
      if (!u.hostname.toLowerCase().includes('facebook.com')) return '';
      if (u.pathname.toLowerCase().includes('profile.php')) {
        const id = u.searchParams.get('id');
        return id && /^\d+$/.test(id) ? `https://www.facebook.com/profile.php?id=${id}` : '';
      }
      const segs = u.pathname.split('/').map((s) => s.trim()).filter(Boolean);
      if (segs.length === 0) return '';
      if (segs[0].toLowerCase() === 'p' && segs[1]) {
        return `https://www.facebook.com/p/${segs[1]}`;
      }
      const first = segs[0];
      if (EXCLUDED_FB_PATHS.has(first.toLowerCase()) || first.length < 2) return '';
      return `https://www.facebook.com/${first}`;
    } catch {
      return '';
    }
  }

  function extractSearchResultFbPages() {
    const host = window.location.hostname.toLowerCase();
    const results = [];
    const seenUrls = new Set();

    if (host.includes('google.')) {
      const anchors = Array.from(document.querySelectorAll('a[href*="facebook.com"]'));
      for (const a of anchors) {
        let href = a.getAttribute('href') || '';
        if (href.startsWith('/url?')) {
          try {
            const target = new URL(href, window.location.origin).searchParams.get('q') || new URL(href, window.location.origin).searchParams.get('url');
            if (target) href = target;
          } catch {}
        }
        const canonical = canonicalizeFbPageUrl(href);
        if (!canonical || seenUrls.has(canonical.toLowerCase())) continue;

        const h3 = a.querySelector('h3') || a.closest('div')?.querySelector('h3');
        const rawTitle = (h3?.innerText || a.innerText || '').trim();
        const title = rawTitle
          .replace(/\s*[-|–—]\s*Facebook.*$/i, '')
          .replace(/\s*\|\s*Home\s*$/i, '')
          .replace(/^Facebook\s*[-|:]\s*/i, '')
          .replace(/https?:\/\/[^\s]+/gi, '')
          .trim();

        if (!title || title.length < 2) continue;
        seenUrls.add(canonical.toLowerCase());

        const card = a.closest('div.MjjYud, div.g, div[data-hveid]') || a.parentElement?.parentElement;
        const snippet = (card?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 360);
        const email = (snippet.match(EMAIL_REGEX) || [])[0] || '';
        const phoneMatch = (snippet.match(PHONE_REGEX) || []).find((p) => {
          const d = p.replace(/\D/g, '');
          return d.length >= 8 && d.length <= 15;
        });

        results.push({
          authorName: title.slice(0, 90),
          profileUrl: canonical,
          commentText: snippet,
          email,
          phone: phoneMatch ? phoneMatch.trim() : '',
        });
        if (results.length >= 30) break;
      }
    } else if (host.includes('facebook.com')) {
      const main = document.querySelector('[role="main"]') || document.body;
      const cards = Array.from(main.querySelectorAll('[role="article"], a[href*="facebook.com/"], a[href^="/"]'));
      for (const el of cards) {
        const anchor = el.tagName === 'A' ? el : el.querySelector('a[href]');
        if (!anchor) continue;
        const href = anchor.getAttribute('href') || '';
        if (/\/(search|posts|watch|reel|groups|events|marketplace|hashtag|login)\b/i.test(href)) continue;

        const canonical = canonicalizeFbPageUrl(href);
        if (!canonical || seenUrls.has(canonical.toLowerCase())) continue;

        const rawName = (anchor.innerText || anchor.getAttribute('aria-label') || '')
          .split('\n')[0]
          .trim();
        if (
          !rawName ||
          rawName.length < 2 ||
          rawName.length > 90 ||
          /^(follow|like|message|add friend|see more|view|关注|发消息|赞)$/i.test(rawName)
        ) {
          continue;
        }

        seenUrls.add(canonical.toLowerCase());
        const container = anchor.closest('[role="article"]') || anchor.parentElement?.parentElement?.parentElement;
        const snippet = (container?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 320);
        const email = (snippet.match(EMAIL_REGEX) || [])[0] || '';
        const phoneMatch = (snippet.match(PHONE_REGEX) || []).find((p) => {
          const d = p.replace(/\D/g, '');
          return d.length >= 8 && d.length <= 15;
        });

        results.push({
          authorName: rawName,
          profileUrl: canonical,
          commentText: snippet,
          email,
          phone: phoneMatch ? phoneMatch.trim() : '',
        });
        if (results.length >= 30) break;
      }
    }

    return { results, url: window.location.href };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'EXTRACT_PAGE_LEAD') {
      try {
        const data = extractPublicLeadFromPage();
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Extract failed' });
      }
      return false;
    }

    if (message?.type === 'EXTRACT_SEARCH_FB_PAGES') {
      try {
        const data = extractSearchResultFbPages();
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Search extract failed' });
      }
      return false;
    }

    if (message?.type === 'EXTRACT_POST_COMMENTS') {
      try {
        const data = extractVisiblePostComments();
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Comment extraction failed' });
      }
      return false;
    }

    if (message?.type === 'INSERT_MESSENGER_TEXT') {
      try {
        const result = insertTextIntoComposer(String(message.text || ''));
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, reason: err?.message || 'Insert failed' });
      }
      return false;
    }

    return false;
  });
})();
