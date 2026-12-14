import { findMatch, normalizeText, VERSION } from './core.js';
import { resolveLanguage, t } from './i18n.js';

const OWNER_RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'direct', 'accounts', 'stories', 'about', 'legal']);
const CARD_SELECTOR = 'article, [role="article"]';
const SCOPE_SELECTOR = 'main, [role="main"], [role="dialog"]';
const OWN_SELECTOR = '[data-iq-owned]:not([data-iq-owned="managed-post"])';

export function pageSupported(path = location.pathname) {
  return path === '/' || /^\/(?:p|reel)\/[^/]+\/?$/.test(path);
}

function profileName(anchor) {
  try {
    const url = new URL(anchor.getAttribute('href'), location.href);
    if (url.origin !== location.origin) return null;
    const match = url.pathname.match(/^\/([a-z0-9_.]+)\/?$/i);
    return match && !OWNER_RESERVED.has(match[1].toLowerCase()) ? match[1].toLowerCase() : null;
  } catch { return null; }
}

function permalinkIds(element) {
  const ids = new Set();
  for (const anchor of element.querySelectorAll('a[href]')) {
    try {
      const url = new URL(anchor.getAttribute('href'), location.href);
      if (url.origin !== location.origin) continue;
      const match = url.pathname.match(/^\/(?:p|reel)\/([a-z0-9_-]+)\/?$/i);
      if (match) ids.add(match[1]);
    } catch { /* Ignore malformed links in page content. */ }
  }
  return ids;
}

function isComment(element, card) {
  if (element.closest('[data-testid*="comment"], [aria-label="Comments"], [aria-label="תגובות"]')) return true;
  const item = element.closest('li');
  if (item && card.contains(item)) {
    // Instagram's single-post view places its caption in the first list item.
    // Subsequent items are comments, even when written by the post's author.
    return item !== item.parentElement?.querySelector(':scope > li');
  }
  return false;
}

function textWithoutControls(element, excluded = null) {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const pieces = [];
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || (excluded && excluded.contains(parent))) continue;
    if (parent.closest('header, nav, button, time, svg, script, style, [hidden], [aria-hidden="true"], ' + OWN_SELECTOR)) continue;
    pieces.push(node.nodeValue);
  }
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

function ownerOf(card) {
  const links = [...card.querySelectorAll('header a[href], a[href]')];
  for (const anchor of links) {
    if (isComment(anchor, card)) continue;
    const name = profileName(anchor);
    if (name) return name;
  }
  return null;
}

function captionNearOwner(anchor, card) {
  let block = anchor.parentElement;
  for (let depth = 0; block && block !== card && depth < 5; depth++, block = block.parentElement) {
    if (block.matches('header, nav, ul, ol') || block.querySelector('header, video, img, ' + CARD_SELECTOR)) break;
    if (isComment(block, card)) break;
    const text = textWithoutControls(block, anchor);
    if (text && !/^(?:follow|following|more|see translation|עוד|עקוב|עוקב|הצג תרגום|•|·|\.)+$/i.test(text)) return text;
  }
  return null;
}

// This interface deliberately reads descriptions, not image text, comments,
// account names, recommendations, or the rest of the page.
export function readCaption(card) {
  for (const element of card.querySelectorAll('h1, [data-testid="post-caption"]')) {
    if (!isComment(element, card)) {
      const text = textWithoutControls(element);
      if (text) return text;
    }
  }
  const owner = ownerOf(card);
  if (!owner) return null;
  const media = card.querySelector('video') ?? [...card.querySelectorAll('img')].find(image => {
    const link = image.closest('a[href]');
    return !image.closest('header') && !(link && profileName(link));
  });
  for (const anchor of card.querySelectorAll('a[href]')) {
    if (anchor.closest('header, nav') || isComment(anchor, card) || profileName(anchor) !== owner) continue;
    // Mobile headers are sometimes ordinary divs. Profile links above the
    // post media belong to that header, not to the caption below the media.
    if (media && (anchor.compareDocumentPosition(media) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    const text = captionNearOwner(anchor, card);
    if (text) return text;
  }
  return null;
}

function safeCard(card, scope) {
  return card !== scope && !card.matches(SCOPE_SELECTOR) && !card.closest(OWN_SELECTOR)
    && !card.querySelector(CARD_SELECTOR) && card.querySelectorAll('header').length <= 1 && permalinkIds(card).size <= 1
    && !!card.querySelector('img, video');
}

export function collectCards(doc = document) {
  const cards = new Set();
  for (const scope of doc.querySelectorAll(SCOPE_SELECTOR)) {
    if (scope.closest(OWN_SELECTOR)) continue;
    for (const card of scope.querySelectorAll(CARD_SELECTOR)) {
      if (safeCard(card, scope)) cards.add(card);
    }
    // Some mobile layouts have no <article>. Anchor each fallback to a real
    // post permalink and reject anything containing multiple post IDs.
    for (const link of scope.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]')) {
      if (link.closest(CARD_SELECTOR + ', ' + OWN_SELECTOR)) continue;
      let candidate = link.parentElement;
      for (let depth = 0; candidate && candidate !== scope && depth < 10; depth++, candidate = candidate.parentElement) {
        const ids = permalinkIds(candidate);
        if (ids.size > 1 || candidate.matches(SCOPE_SELECTOR)) break;
        if (ids.size === 1 && safeCard(candidate, scope) && readCaption(candidate)) {
          cards.add(candidate);
          break;
        }
      }
    }
  }
  // Keep the outer semantic card if a fallback happens to be nested within it.
  return [...cards].filter(card => ![...cards].some(other => other !== card && other.contains(card)));
}

function identity(card, caption) {
  const id = [...permalinkIds(card)][0];
  const media = card.querySelector('video, img');
  return `${id ?? media?.getAttribute('src') ?? ''}\n${ownerOf(card) ?? ''}\n${normalizeText(caption)}`;
}

const CSS = `
html[data-iq-boot] :is(main,[role="main"],[role="dialog"]) :is(article,[role="article"]) {visibility:hidden!important}
html[data-iq-shield] :is(main,[role="main"],[role="dialog"]) :is(article,[role="article"]):not([data-iq-reviewed]) {visibility:hidden!important}
[data-iq-state="cover"],[data-iq-state="remove"]{display:none!important}
[data-iq-state="blur"]{position:relative!important;isolation:isolate!important;overflow:hidden!important}
[data-iq-state="blur"]>:not([data-iq-blur-overlay]){filter:blur(18px)!important;pointer-events:none!important;user-select:none!important}
[data-iq-blur-overlay]{position:absolute!important;z-index:2147483644!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%)!important;width:min(calc(100% - 32px),420px)!important;box-sizing:border-box!important;display:grid!important;grid-template-columns:50px minmax(0,1fr)!important;grid-template-rows:auto auto auto!important;align-items:center!important;column-gap:14px!important;row-gap:5px!important;padding:16px!important;border:1px solid #329a62!important;border-radius:24px!important;background:#07301ff0!important;backdrop-filter:blur(8px)!important;box-shadow:0 8px 30px #0007!important;color:#f1fff5!important;text-align:start!important;font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
[data-iq-blur-icon]{grid-column:1!important;grid-row:1/3!important;width:50px!important;height:50px!important;display:grid!important;place-items:center!important;border-radius:50%!important;background:#087c40!important;color:white!important}
[data-iq-blur-icon] svg{width:27px!important;height:27px!important}
[data-iq-blur-title]{grid-column:2!important;grid-row:1!important;font-size:18px!important;font-weight:750!important}
[data-iq-blur-message]{grid-column:2!important;grid-row:2!important;font-size:14px!important;opacity:.92!important}
[data-iq-blur-overlay] button{grid-column:1/3!important;grid-row:3!important;justify-self:center!important;min-width:165px!important;max-width:100%!important;margin-top:8px!important;padding:8px 20px!important;border:1px solid #8fdbad!important;border-radius:100px!important;background:#0a3525!important;color:#f4fff7!important;font:inherit!important;cursor:pointer!important;white-space:nowrap!important}
[data-iq-placeholder]{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;margin:10px auto!important;padding:18px!important;max-width:630px!important;min-height:86px!important;background:#102325!important;border:1px solid #2e5655!important;border-radius:16px!important;color:#e6f7ee!important;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
[data-iq-placeholder] button{font:inherit!important;color:#b8f5c8!important;background:#203e3d!important;border:1px solid #3b6662!important;border-radius:10px!important;padding:9px 13px!important;cursor:pointer!important;white-space:nowrap!important}
`;

export function bootstrapShield(doc = document) {
  const style = doc.createElement('style');
  style.dataset.iqOwned = 'style';
  style.dataset.iqBuild = VERSION;
  style.textContent = CSS;
  (doc.head ?? doc.documentElement)?.append(style);
  doc.documentElement?.setAttribute('data-iq-boot', '');
  // Fail open if initialization itself fails; never strand the user's feed.
  const timeout = setTimeout(() => doc.documentElement?.removeAttribute('data-iq-boot'), 2200);
  return { style, finish() { clearTimeout(timeout); doc.documentElement?.removeAttribute('data-iq-boot'); } };
}

export function createInstagramFilter({ doc = document, getSettings, onChange = () => {} }) {
  const records = new Map();
  let observer, frame, lateTimer, routeTimer;
  let path = doc.location?.pathname ?? '/';
  let stopped = false;
  let pausedVideos = 0;
  let stats = { supported: true, posts: 0, captions: 0, blocked: 0, revealed: 0, waiting: 0, pausedVideos: 0 };

  function clearState(card, record) {
    if (record) record.state = null;
    card.removeAttribute('data-iq-state');
    if (record?.placeholder) record.placeholder.remove();
    if (record?.overlay) record.overlay.remove();
    if (record) { record.placeholder = null; record.overlay = null; }
  }

  function placeholderFor(card, record, settings) {
    if (!record.placeholder?.isConnected) {
      const placeholder = doc.createElement('div');
      placeholder.dataset.iqOwned = 'placeholder';
      placeholder.dataset.iqBuild = VERSION;
      placeholder.dataset.iqPlaceholder = '';
      const text = doc.createElement('span');
      text.dataset.iqPlaceholderText = '';
      const reveal = doc.createElement('button');
      reveal.type = 'button';
      reveal.dataset.iqReveal = '';
      reveal.addEventListener('click', () => {
        record.revealed = true;
        clearState(card, record);
        scan();
      });
      placeholder.append(text, reveal);
      card.before(placeholder);
      record.placeholder = placeholder;
    }
    const language = resolveLanguage(settings.language, doc.documentElement?.lang, doc.defaultView?.navigator.language);
    record.placeholder.lang = language;
    record.placeholder.dir = language === 'he' ? 'rtl' : 'ltr';
    record.placeholder.querySelector('[data-iq-placeholder-text]').textContent = t(language, 'mutedPost');
    record.placeholder.querySelector('[data-iq-reveal]').textContent = t(language, 'reveal');
  }

  function blurOverlayFor(card, record, settings) {
    if (!record.overlay?.isConnected) {
      const overlay = doc.createElement('div');
      overlay.dataset.iqOwned = 'overlay';
      overlay.dataset.iqBuild = VERSION;
      overlay.dataset.iqBlurOverlay = '';
      overlay.setAttribute('role', 'group');
      const icon = doc.createElement('span');
      icon.dataset.iqBlurIcon = '';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11.8 11.8 0 0 1 12 5c5.2 0 8.6 4.7 9.5 6-.4.6-1.3 1.9-2.8 3.1M6.2 6.2C3.8 7.7 2.5 10 2.5 11c.9 1.3 4.3 6 9.5 6 1 0 2-.2 2.9-.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const title = doc.createElement('strong');
      title.dataset.iqBlurTitle = '';
      const message = doc.createElement('span');
      message.dataset.iqBlurMessage = '';
      const reveal = doc.createElement('button');
      reveal.type = 'button';
      reveal.dataset.iqReveal = '';
      reveal.addEventListener('click', () => {
        record.revealed = true;
        clearState(card, record);
        scan();
      });
      overlay.append(icon, title, message, reveal);
      card.append(overlay);
      record.overlay = overlay;
    }
    const language = resolveLanguage(settings.language, doc.documentElement?.lang, doc.defaultView?.navigator.language);
    record.overlay.lang = language;
    record.overlay.dir = language === 'he' ? 'rtl' : 'ltr';
    record.overlay.setAttribute('aria-label', t(language, 'mutedPost'));
    record.overlay.querySelector('[data-iq-blur-title]').textContent = t(language, 'blurTitle');
    record.overlay.querySelector('[data-iq-blur-message]').textContent = t(language, 'blurMessage');
    record.overlay.querySelector('[data-iq-reveal]').textContent = t(language, 'reveal');
  }

  function scan() {
    if (stopped) return;
    const settings = getSettings();
    path = doc.location?.pathname ?? '/';
    const supported = pageSupported(path);
    const active = supported && settings.enabled;
    doc.documentElement?.toggleAttribute('data-iq-shield', active);
    const cards = supported ? collectCards(doc) : [];
    const current = new Set(cards);
    for (const [card, record] of records) {
      if (!current.has(card)) {
        clearState(card, record);
        card.removeAttribute('data-iq-reviewed');
        card.removeAttribute('data-iq-owned');
        records.delete(card);
      }
    }
    const next = { supported, posts: cards.length, captions: 0, blocked: 0, revealed: 0, waiting: 0, pausedVideos };
    let needsLateScan = false;
    for (const card of cards) {
      // Legacy builds skip app-owned nodes. Claim only recognized post cards
      // so an installed older build cannot add a second notice or re-hide them.
      card.dataset.iqOwned = 'managed-post';
      const caption = readCaption(card);
      const id = identity(card, caption);
      let record = records.get(card);
      if (!record || record.id !== id) {
        clearState(card, record);
        record = { id, revealed: false, firstSeen: Date.now(), placeholder: null, overlay: null };
        records.set(card, record);
      }
      if (caption) next.captions++;
      // A textless image is released after a short loading grace. It is always
      // rescanned when its caption arrives; there is no permanent "parsed" flag.
      const waiting = active && !caption && Date.now() - record.firstSeen < 1200;
      if (waiting) { card.removeAttribute('data-iq-reviewed'); next.waiting++; needsLateScan = true; }
      else card.setAttribute('data-iq-reviewed', '');
      const match = active && caption ? findMatch(caption, settings) : null;
      if (!match || record.revealed) {
        clearState(card, record);
        if (match && record.revealed) next.revealed++;
        continue;
      }
      next.blocked++;
      record.state = settings.mode;
      card.setAttribute('data-iq-state', settings.mode);
      for (const video of card.querySelectorAll('video')) {
        if (!video.paused) { video.pause(); pausedVideos++; }
      }
      if (settings.mode === 'remove') {
        if (record.placeholder) record.placeholder.remove();
        if (record.overlay) record.overlay.remove();
        record.placeholder = null;
        record.overlay = null;
      } else if (settings.mode === 'blur') {
        if (record.placeholder) record.placeholder.remove();
        record.placeholder = null;
        blurOverlayFor(card, record, settings);
      } else {
        if (record.overlay) record.overlay.remove();
        record.overlay = null;
        placeholderFor(card, record, settings);
      }
    }
    next.pausedVideos = pausedVideos;
    if (JSON.stringify(stats) !== JSON.stringify(next)) { stats = next; onChange({ ...stats }); }
    if (needsLateScan && !lateTimer) lateTimer = setTimeout(() => { lateTimer = null; scan(); }, 1250);
  }

  function schedule() {
    if (stopped || frame) return;
    frame = requestAnimationFrame(() => { frame = null; scan(); });
  }

  return {
    start() {
      observer = new MutationObserver(changes => {
        const meaningful = changes.some(change => {
          if (change.attributeName === 'data-iq-state') {
            const record = records.get(change.target);
            return !!record && (change.target.getAttribute('data-iq-state') ?? null) !== (record.state ?? null);
          }
          if (change.target.parentElement?.closest(OWN_SELECTOR) || change.target.closest?.(OWN_SELECTOR)) return false;
          if (change.type !== 'childList') return true;
          const nodes = [...change.addedNodes, ...change.removedNodes];
          return nodes.some(node => node.nodeType !== 1 || !node.matches?.(OWN_SELECTOR));
        });
        if (meaningful) schedule();
      });
      observer.observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href', 'src', 'role', 'aria-label', 'data-iq-state'] });
      routeTimer = setInterval(() => {
        if (path !== doc.location.pathname) schedule();
        // Keep controls next to their cards if Instagram moves a card in the DOM.
        for (const [card, record] of records) {
          if (record.placeholder?.isConnected && record.placeholder.nextElementSibling !== card && card.isConnected) card.before(record.placeholder);
        }
      }, 700);
      scan();
      onChange({ ...stats });
    },
    refresh({ resetRevealed = false } = {}) {
      if (resetRevealed) for (const record of records.values()) record.revealed = false;
      scan();
    },
    stats: () => ({ ...stats }),
    stop() {
      stopped = true;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(lateTimer);
      clearInterval(routeTimer);
      for (const [card, record] of records) { clearState(card, record); card.removeAttribute('data-iq-reviewed'); card.removeAttribute('data-iq-owned'); }
      records.clear();
      doc.documentElement?.removeAttribute('data-iq-shield');
    },
  };
}
