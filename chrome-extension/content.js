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
