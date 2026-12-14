import { findMatch, normalizeText } from './core.js';
import { resolveLanguage, t } from './i18n.js';

const OWNER_RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'direct', 'accounts', 'stories', 'about', 'legal']);
const CARD_SELECTOR = 'article, [role="article"]';
const SCOPE_SELECTOR = 'main, [role="main"], [role="dialog"]';
const OWN_SELECTOR = '[data-iq-owned]';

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
[data-iq-state="blur"]{filter:blur(20px)!important;pointer-events:none!important;user-select:none!important}
[data-iq-placeholder]{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;margin:10px auto!important;padding:18px!important;max-width:630px!important;min-height:86px!important;background:#102325!important;border:1px solid #2e5655!important;border-radius:16px!important;color:#e6f7ee!important;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
[data-iq-placeholder] button{font:inherit!important;color:#b8f5c8!important;background:#203e3d!important;border:1px solid #3b6662!important;border-radius:10px!important;padding:9px 13px!important;cursor:pointer!important;white-space:nowrap!important}
`;

export function bootstrapShield(doc = document) {
  const style = doc.createElement('style');
  style.dataset.iqOwned = 'style';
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
    card.removeAttribute('data-iq-state');
    if (record?.placeholder) record.placeholder.remove();
    if (record) record.placeholder = null;
  }

  function placeholderFor(card, record, settings) {
    if (!record.placeholder?.isConnected) {
      const placeholder = doc.createElement('div');
      placeholder.dataset.iqOwned = 'placeholder';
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
        records.delete(card);
      }
    }
    const next = { supported, posts: cards.length, captions: 0, blocked: 0, revealed: 0, waiting: 0, pausedVideos };
    let needsLateScan = false;
    for (const card of cards) {
      const caption = readCaption(card);
      const id = identity(card, caption);
      let record = records.get(card);
      if (!record || record.id !== id) {
        clearState(card, record);
        record = { id, revealed: false, firstSeen: Date.now(), placeholder: null };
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
      card.setAttribute('data-iq-state', settings.mode);
      for (const video of card.querySelectorAll('video')) {
        if (!video.paused) { video.pause(); pausedVideos++; }
      }
      if (settings.mode === 'remove') {
        if (record.placeholder) record.placeholder.remove();
        record.placeholder = null;
      } else placeholderFor(card, record, settings);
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
          if (change.target.parentElement?.closest(OWN_SELECTOR) || change.target.closest?.(OWN_SELECTOR)) return false;
          if (change.type !== 'childList') return true;
          const nodes = [...change.addedNodes, ...change.removedNodes];
          return nodes.some(node => node.nodeType !== 1 || !node.matches?.(OWN_SELECTOR));
        });
        if (meaningful) schedule();
      });
      observer.observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href', 'src', 'role', 'aria-label'] });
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
      for (const [card, record] of records) { clearState(card, record); card.removeAttribute('data-iq-reviewed'); }
      records.clear();
      doc.documentElement?.removeAttribute('data-iq-shield');
    },
  };
}
