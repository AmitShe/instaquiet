// ==UserScript==
// @name         InstaQuiet — מסנן הפיד
// @namespace    instaquiet.local
// @version      0.3.1
// @description  הסתרת פוסטים שלמים באינסטגרם לפי מילים בתיאור. עיבוד מקומי בלבד.
// @match        https://www.instagram.com/*
// @match        https://instagram.com/*
// @grant        GM.getValue
// @grant        GM.setValue
// @inject-into  content
// @run-at       document-start
// @noframes
// ==/UserScript==
(() => {
  // src/core.js
  var VERSION = "0.3.1";
  var DEFAULTS = Object.freeze({
    enabled: true,
    words: ["Marvel", "Avengers", "Doomsday", "MCU"],
    mode: "cover",
    wholeWords: false,
    language: "auto"
  });
  function normalizeText(value) {
    return String(value ?? "").normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function cleanWords(words) {
    if (!Array.isArray(words)) throw new Error("רשימת המילים אינה תקינה.");
    if (words.length > 500) throw new Error("אפשר להוסיף עד 500 מילים וביטויים.");
    const seen = /* @__PURE__ */ new Set();
    return words.flatMap((value) => {
      if (typeof value !== "string") throw new Error("כל ביטוי צריך להיות טקסט.");
      const word = value.normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/g, "").trim();
      if (word.length > 200) throw new Error("כל ביטוי יכול להכיל עד 200 תווים.");
      const key = normalizeText(word);
      if (!key || seen.has(key)) return [];
      seen.add(key);
      return [word];
    });
  }
  function normalizeSettings(value = {}) {
    return {
      enabled: typeof value.enabled === "boolean" ? value.enabled : DEFAULTS.enabled,
      words: cleanWords(Array.isArray(value.words) ? value.words : DEFAULTS.words),
      mode: ["cover", "blur", "remove"].includes(value.mode) ? value.mode : DEFAULTS.mode,
      wholeWords: value.wholeWords === true,
      language: ["auto", "he", "en"].includes(value.language) ? value.language : DEFAULTS.language
    };
  }
  var letter = /[\p{L}\p{N}_]/u;
  function findMatch(text, settings) {
    const caption = normalizeText(text);
    if (!settings.enabled || !caption) return null;
    for (const word of settings.words) {
      const needle = normalizeText(word);
      if (!needle) continue;
      let offset = caption.indexOf(needle);
      while (offset !== -1) {
        const before = Array.from(caption.slice(0, offset)).at(-1) ?? "";
        const after = Array.from(caption.slice(offset + needle.length))[0] ?? "";
        if (!settings.wholeWords || !letter.test(before) && !letter.test(after)) return word;
        offset = caption.indexOf(needle, offset + 1);
      }
    }
    return null;
  }
  function importSettings(text, current = DEFAULTS) {
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      throw new Error("הקובץ אינו קובץ JSON תקין.");
    }
    if (!value || typeof value !== "object") throw new Error("מבנה הקובץ אינו נתמך.");
    if (value.format === "instaquiet" && value.version === 1 && Array.isArray(value.settings?.words)) {
      return normalizeSettings(value.settings);
    }
    if (value.groups && typeof value.groups === "object") {
      const patterns = Object.values(value.groups).flatMap((group) => Array.isArray(group?.patterns) ? group.patterns : []);
      if (patterns.some((pattern) => pattern.patternType !== "keyword" || typeof pattern.word !== "string")) {
        throw new Error("ייבוא מ־Mutable תומך במילות מפתח בלבד.");
      }
      return normalizeSettings({ ...current, words: patterns.map((pattern) => pattern.word) });
    }
    throw new Error("אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.");
  }
  function exportSettings(settings) {
    return JSON.stringify({ format: "instaquiet", version: 1, settings: normalizeSettings(settings) }, null, 2);
  }

  // src/i18n.js
  var STRINGS = {
    he: {
      launcher: "מסנן הפיד",
      openSettings: "פתח הגדרות מסנן הפיד",
      title: "מסנן הפיד",
      eyebrow: "הפיד שלך, הבחירה שלך",
      close: "סגור הגדרות",
      active: "הסינון פעיל",
      localOnly: "מקומי במכשיר",
      blocked: "פוסטים מוסתרים כרגע",
      scanned: "תיאורים נבדקו במסך הזה",
      wordsLabel: "מה להוציא מהפיד?",
      wordsNote: "מילה או ביטוי בכל שורה. כשיש התאמה בתיאור, כל הפוסט מסונן.",
      wordCount: (count) => `${count} ביטויים`,
      matchHelp: "עברית ואנגלית · רווחים מיותרים מנוקים",
      modeLabel: "איך לסנן?",
      modeCover: "להסתיר ולהשאיר כפתור חשיפה",
      modeBlur: "לטשטש עם הודעה וכפתור חשיפה",
      modeRemove: "להעלים את הפוסט מהפיד",
      wholeWords: "התאמה למילים שלמות בלבד",
      notice: "הסינון מתבסס על תיאור הפוסט. הוא אינו מפענח טקסט מתוך תמונה או דיבור בסרטון. הודעות פרטיות ו־Stories אינם נסרקים.",
      import: "ייבוא מ־Mutable / מקובץ",
      export: "ייצוא ההגדרות",
      diagnostics: "מצב המסנן ופרטי אבחון",
      reset: "סנן שוב גם פוסטים שחשפתי",
      unsupported: "בגרסה הזו הסינון פועל בפיד הראשי ובדף של פוסט בודד. הוא אינו פעיל במסך הנוכחי.",
      noCaptions: "נמצאו פוסטים, אבל עדיין לא זוהו תיאורים לקריאה.",
      saved: "נשמר. הפוסטים בעמוד נבדקו מחדש.",
      refreshed: "הפוסטים נבדקו מחדש.",
      saveError: "שמירת ההגדרות נכשלה.",
      importReady: "הקובץ נטען. לחץ על שמירת ההגדרות כדי להחיל אותו.",
      exportReady: "קובץ ההגדרות השמורות מוכן להורדה.",
      fileTooLarge: "הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.",
      importError: "ייבוא ההגדרות נכשל.",
      wordLimit: "בדוק את אורך הרשימה",
      save: "שמירת ההגדרות",
      privacy: "ללא חשבון נוסף · ללא שליחת תוכן לשרת",
      language: "שפת הממשק",
      languageAuto: "לפי שפת האתר",
      languageHebrew: "עברית",
      languageEnglish: "English",
      mutedPost: "הפוסט הזה הוסתר לפי רשימת הסינון שלך",
      reveal: "הצג בכל זאת",
      blurTitle: "הפוסט הוסתר",
      blurMessage: "התיאור תאם למילות הסינון שלך",
      storage: "אחסון",
      scope: "היקף",
      homeFeed: "הפיד הראשי",
      singlePost: "פוסט בודד",
      inactive: "לא פעיל",
      postsDetected: "פוסטים שזוהו",
      captionsRead: "תיאורים שנקראו",
      postsBlocked: "פוסטים שסוננו",
      revealed: "נחשפו",
      waiting: "ממתינים לתיאור",
      videosPaused: "סרטונים שהושהו",
      initializationError: "מסנן הפיד לא נטען · לחץ לפרטים",
      installationError: "בדוק את התקנת Userscripts ואת הרשאות התוסף.",
      errors: {
        "רשימת המילים אינה תקינה.": "רשימת המילים אינה תקינה.",
        "אפשר להוסיף עד 500 מילים וביטויים.": "אפשר להוסיף עד 500 מילים וביטויים.",
        "כל ביטוי צריך להיות טקסט.": "כל ביטוי צריך להיות טקסט.",
        "כל ביטוי יכול להכיל עד 200 תווים.": "כל ביטוי יכול להכיל עד 200 תווים.",
        "הקובץ אינו קובץ JSON תקין.": "הקובץ אינו קובץ JSON תקין.",
        "מבנה הקובץ אינו נתמך.": "מבנה הקובץ אינו נתמך.",
        "ייבוא מ־Mutable תומך במילות מפתח בלבד.": "ייבוא מ־Mutable תומך במילות מפתח בלבד.",
        "אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.": "אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable."
      }
    },
    en: {
      launcher: "Feed filter",
      openSettings: "Open feed filter settings",
      title: "Feed filter",
      eyebrow: "Your feed, your rules",
      close: "Close settings",
      active: "Filtering is on",
      localOnly: "Stored on this device",
      blocked: "Posts filtered on this screen",
      scanned: "Captions checked on this screen",
      wordsLabel: "What should be filtered?",
      wordsNote: "Enter one word or phrase per line. A caption match filters the entire post.",
      wordCount: (count) => `${count} ${count === 1 ? "phrase" : "phrases"}`,
      matchHelp: "English and Hebrew · Extra spaces are trimmed",
      modeLabel: "How should a match appear?",
      modeCover: "Hide it with a reveal button",
      modeBlur: "Blur it with a notice and reveal button",
      modeRemove: "Remove the post from the feed",
      wholeWords: "Match whole words only",
      notice: "Filtering uses post captions. It cannot read text in images or recognize speech in videos. Stories and direct messages are not scanned.",
      import: "Import from Mutable / file",
      export: "Export settings",
      diagnostics: "Filter status and diagnostics",
      reset: "Filter posts I revealed again",
      unsupported: "Filtering is supported on the home feed and individual post pages. It is inactive on this screen.",
      noCaptions: "Posts were found, but no readable captions have been detected yet.",
      saved: "Saved. Posts on this page were checked again.",
      refreshed: "Posts were checked again.",
      saveError: "Could not save settings.",
      importReady: "Settings loaded. Save to apply them.",
      exportReady: "Your saved settings file is ready to download.",
      fileTooLarge: "The file is too large. Import a file up to 1 MB.",
      importError: "Could not import settings.",
      wordLimit: "Check the list length",
      save: "Save settings",
      privacy: "No extra account · No content sent to a server",
      language: "Interface language",
      languageAuto: "Use website language",
      languageHebrew: "עברית",
      languageEnglish: "English",
      mutedPost: "This post was filtered by your keyword list",
      reveal: "Show anyway",
      blurTitle: "Post hidden",
      blurMessage: "Matched your keywords",
      storage: "Storage",
      scope: "Scope",
      homeFeed: "home feed",
      singlePost: "single post",
      inactive: "inactive",
      postsDetected: "Posts detected",
      captionsRead: "Captions read",
      postsBlocked: "Posts filtered",
      revealed: "Revealed",
      waiting: "Waiting for captions",
      videosPaused: "Videos paused",
      initializationError: "Feed filter did not load · Tap for details",
      installationError: "Check the Userscripts installation and extension permissions.",
      errors: {
        "רשימת המילים אינה תקינה.": "The keyword list is invalid.",
        "אפשר להוסיף עד 500 מילים וביטויים.": "You can add up to 500 words and phrases.",
        "כל ביטוי צריך להיות טקסט.": "Each phrase must be text.",
        "כל ביטוי יכול להכיל עד 200 תווים.": "Each phrase can be up to 200 characters.",
        "הקובץ אינו קובץ JSON תקין.": "The file is not valid JSON.",
        "מבנה הקובץ אינו נתמך.": "This file structure is not supported.",
        "ייבוא מ־Mutable תומך במילות מפתח בלבד.": "Mutable import supports keyword patterns only.",
        "אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.": "Import an InstaQuiet settings file or a Mutable settings file.",
        "הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.": "The file is too large. Import a file up to 1 MB."
      }
    }
  };
  function resolveLanguage(preference = "auto", documentLanguage = "", systemLanguage = "") {
    if (preference === "he" || preference === "en") return preference;
    const pageLanguage = String(documentLanguage).trim().toLowerCase();
    const language = pageLanguage || String(systemLanguage).trim().toLowerCase();
    return language.startsWith("he") ? "he" : "en";
  }
  function t(language, key, ...args) {
    const value = STRINGS[language]?.[key] ?? STRINGS.en[key] ?? key;
    return typeof value === "function" ? value(...args) : value;
  }
  function translateError(error, language, fallbackKey = "importError") {
    const message = typeof error === "string" ? error : error?.message;
    return STRINGS[language]?.errors?.[message] ?? (language === "en" ? t(language, fallbackKey) : message ?? t(language, fallbackKey));
  }

  // src/instagram.js
  var OWNER_RESERVED = /* @__PURE__ */ new Set(["p", "reel", "reels", "explore", "direct", "accounts", "stories", "about", "legal"]);
  var CARD_SELECTOR = 'article, [role="article"]';
  var SCOPE_SELECTOR = 'main, [role="main"], [role="dialog"]';
  var OWN_SELECTOR = '[data-iq-owned]:not([data-iq-owned="managed-post"])';
  function pageSupported(path = location.pathname) {
    return path === "/" || /^\/(?:p|reel)\/[^/]+\/?$/.test(path);
  }
  function profileName(anchor) {
    try {
      const url = new URL(anchor.getAttribute("href"), location.href);
      if (url.origin !== location.origin) return null;
      const match = url.pathname.match(/^\/([a-z0-9_.]+)\/?$/i);
      return match && !OWNER_RESERVED.has(match[1].toLowerCase()) ? match[1].toLowerCase() : null;
    } catch {
      return null;
    }
  }
  function permalinkIds(element) {
    const ids = /* @__PURE__ */ new Set();
    for (const anchor of element.querySelectorAll("a[href]")) {
      try {
        const url = new URL(anchor.getAttribute("href"), location.href);
        if (url.origin !== location.origin) continue;
        const match = url.pathname.match(/^\/(?:p|reel)\/([a-z0-9_-]+)\/?$/i);
        if (match) ids.add(match[1]);
      } catch {
      }
    }
    return ids;
  }
  function isComment(element, card) {
    if (element.closest('[data-testid*="comment"], [aria-label="Comments"], [aria-label="תגובות"]')) return true;
    const item = element.closest("li");
    if (item && card.contains(item)) {
      return item !== item.parentElement?.querySelector(":scope > li");
    }
    return false;
  }
  function textWithoutControls(element, excluded = null) {
    const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const pieces = [];
    let node;
    while (node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || excluded && excluded.contains(parent)) continue;
      if (parent.closest('header, nav, button, time, svg, script, style, [hidden], [aria-hidden="true"], ' + OWN_SELECTOR)) continue;
      pieces.push(node.nodeValue);
    }
    return pieces.join(" ").replace(/\s+/g, " ").trim();
  }
  function ownerOf(card) {
    const links = [...card.querySelectorAll("header a[href], a[href]")];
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
      if (block.matches("header, nav, ul, ol") || block.querySelector("header, video, img, " + CARD_SELECTOR)) break;
      if (isComment(block, card)) break;
      const text = textWithoutControls(block, anchor);
      if (text && !/^(?:follow|following|more|see translation|עוד|עקוב|עוקב|הצג תרגום|•|·|\.)+$/i.test(text)) return text;
    }
    return null;
  }
  function readCaption(card) {
    for (const element of card.querySelectorAll('h1, [data-testid="post-caption"]')) {
      if (!isComment(element, card)) {
        const text = textWithoutControls(element);
        if (text) return text;
      }
    }
    const owner = ownerOf(card);
    if (!owner) return null;
    const media = card.querySelector("video") ?? [...card.querySelectorAll("img")].find((image) => {
      const link = image.closest("a[href]");
      return !image.closest("header") && !(link && profileName(link));
    });
    for (const anchor of card.querySelectorAll("a[href]")) {
      if (anchor.closest("header, nav") || isComment(anchor, card) || profileName(anchor) !== owner) continue;
      if (media && anchor.compareDocumentPosition(media) & Node.DOCUMENT_POSITION_FOLLOWING) continue;
      const text = captionNearOwner(anchor, card);
      if (text) return text;
    }
    return null;
  }
  function safeCard(card, scope) {
    return card !== scope && !card.matches(SCOPE_SELECTOR) && !card.closest(OWN_SELECTOR) && !card.querySelector(CARD_SELECTOR) && card.querySelectorAll("header").length <= 1 && permalinkIds(card).size <= 1 && !!card.querySelector("img, video");
  }
  function collectCards(doc = document) {
    const cards = /* @__PURE__ */ new Set();
    for (const scope of doc.querySelectorAll(SCOPE_SELECTOR)) {
      if (scope.closest(OWN_SELECTOR)) continue;
      for (const card of scope.querySelectorAll(CARD_SELECTOR)) {
        if (safeCard(card, scope)) cards.add(card);
      }
      for (const link of scope.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]')) {
        if (link.closest(CARD_SELECTOR + ", " + OWN_SELECTOR)) continue;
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
    return [...cards].filter((card) => ![...cards].some((other) => other !== card && other.contains(card)));
  }
  function identity(card, caption) {
    const id = [...permalinkIds(card)][0];
    const media = card.querySelector("video, img");
    return `${id ?? media?.getAttribute("src") ?? ""}
${ownerOf(card) ?? ""}
${normalizeText(caption)}`;
  }
  var CSS = `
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
  function bootstrapShield(doc = document) {
    const style = doc.createElement("style");
    style.dataset.iqOwned = "style";
    style.dataset.iqBuild = VERSION;
    style.textContent = CSS;
    (doc.head ?? doc.documentElement)?.append(style);
    doc.documentElement?.setAttribute("data-iq-boot", "");
    const timeout = setTimeout(() => doc.documentElement?.removeAttribute("data-iq-boot"), 2200);
    return { style, finish() {
      clearTimeout(timeout);
      doc.documentElement?.removeAttribute("data-iq-boot");
    } };
  }
  function createInstagramFilter({ doc = document, getSettings, onChange = () => {
  } }) {
    const records = /* @__PURE__ */ new Map();
    let observer, frame, lateTimer, routeTimer;
    let path = doc.location?.pathname ?? "/";
    let stopped = false;
    let pausedVideos = 0;
    let stats = { supported: true, posts: 0, captions: 0, blocked: 0, revealed: 0, waiting: 0, pausedVideos: 0 };
    function clearState(card, record) {
      if (record) record.state = null;
      card.removeAttribute("data-iq-state");
      if (record?.placeholder) record.placeholder.remove();
      if (record?.overlay) record.overlay.remove();
      if (record) {
        record.placeholder = null;
        record.overlay = null;
      }
    }
    function placeholderFor(card, record, settings) {
      if (!record.placeholder?.isConnected) {
        const placeholder = doc.createElement("div");
        placeholder.dataset.iqOwned = "placeholder";
        placeholder.dataset.iqBuild = VERSION;
        placeholder.dataset.iqPlaceholder = "";
        const text = doc.createElement("span");
        text.dataset.iqPlaceholderText = "";
        const reveal = doc.createElement("button");
        reveal.type = "button";
        reveal.dataset.iqReveal = "";
        reveal.addEventListener("click", () => {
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
      record.placeholder.dir = language === "he" ? "rtl" : "ltr";
      record.placeholder.querySelector("[data-iq-placeholder-text]").textContent = t(language, "mutedPost");
      record.placeholder.querySelector("[data-iq-reveal]").textContent = t(language, "reveal");
    }
    function blurOverlayFor(card, record, settings) {
      if (!record.overlay?.isConnected) {
        const overlay = doc.createElement("div");
        overlay.dataset.iqOwned = "overlay";
        overlay.dataset.iqBuild = VERSION;
        overlay.dataset.iqBlurOverlay = "";
        overlay.setAttribute("role", "group");
        const icon = doc.createElement("span");
        icon.dataset.iqBlurIcon = "";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11.8 11.8 0 0 1 12 5c5.2 0 8.6 4.7 9.5 6-.4.6-1.3 1.9-2.8 3.1M6.2 6.2C3.8 7.7 2.5 10 2.5 11c.9 1.3 4.3 6 9.5 6 1 0 2-.2 2.9-.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const title = doc.createElement("strong");
        title.dataset.iqBlurTitle = "";
        const message = doc.createElement("span");
        message.dataset.iqBlurMessage = "";
        const reveal = doc.createElement("button");
        reveal.type = "button";
        reveal.dataset.iqReveal = "";
        reveal.addEventListener("click", () => {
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
      record.overlay.dir = language === "he" ? "rtl" : "ltr";
      record.overlay.setAttribute("aria-label", t(language, "mutedPost"));
      record.overlay.querySelector("[data-iq-blur-title]").textContent = t(language, "blurTitle");
      record.overlay.querySelector("[data-iq-blur-message]").textContent = t(language, "blurMessage");
      record.overlay.querySelector("[data-iq-reveal]").textContent = t(language, "reveal");
    }
    function scan() {
      if (stopped) return;
      const settings = getSettings();
      path = doc.location?.pathname ?? "/";
      const supported = pageSupported(path);
      const active = supported && settings.enabled;
      doc.documentElement?.toggleAttribute("data-iq-shield", active);
      const cards = supported ? collectCards(doc) : [];
      const current = new Set(cards);
      for (const [card, record] of records) {
        if (!current.has(card)) {
          clearState(card, record);
          card.removeAttribute("data-iq-reviewed");
          card.removeAttribute("data-iq-owned");
          records.delete(card);
        }
      }
      const next = { supported, posts: cards.length, captions: 0, blocked: 0, revealed: 0, waiting: 0, pausedVideos };
      let needsLateScan = false;
      for (const card of cards) {
        card.dataset.iqOwned = "managed-post";
        const caption = readCaption(card);
        const id = identity(card, caption);
        let record = records.get(card);
        if (!record || record.id !== id) {
          clearState(card, record);
          record = { id, revealed: false, firstSeen: Date.now(), placeholder: null, overlay: null };
          records.set(card, record);
        }
        if (caption) next.captions++;
        const waiting = active && !caption && Date.now() - record.firstSeen < 1200;
        if (waiting) {
          card.removeAttribute("data-iq-reviewed");
          next.waiting++;
          needsLateScan = true;
        } else card.setAttribute("data-iq-reviewed", "");
        const match = active && caption ? findMatch(caption, settings) : null;
        if (!match || record.revealed) {
          clearState(card, record);
          if (match && record.revealed) next.revealed++;
          continue;
        }
        next.blocked++;
        record.state = settings.mode;
        card.setAttribute("data-iq-state", settings.mode);
        for (const video of card.querySelectorAll("video")) {
          if (!video.paused) {
            video.pause();
            pausedVideos++;
          }
        }
        if (settings.mode === "remove") {
          if (record.placeholder) record.placeholder.remove();
          if (record.overlay) record.overlay.remove();
          record.placeholder = null;
          record.overlay = null;
        } else if (settings.mode === "blur") {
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
      if (JSON.stringify(stats) !== JSON.stringify(next)) {
        stats = next;
        onChange({ ...stats });
      }
      if (needsLateScan && !lateTimer) lateTimer = setTimeout(() => {
        lateTimer = null;
        scan();
      }, 1250);
    }
    function schedule() {
      if (stopped || frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        scan();
      });
    }
    return {
      start() {
        observer = new MutationObserver((changes) => {
          const meaningful = changes.some((change) => {
            if (change.attributeName === "data-iq-state") {
              const record = records.get(change.target);
              return !!record && (change.target.getAttribute("data-iq-state") ?? null) !== (record.state ?? null);
            }
            if (change.target.parentElement?.closest(OWN_SELECTOR) || change.target.closest?.(OWN_SELECTOR)) return false;
            if (change.type !== "childList") return true;
            const nodes = [...change.addedNodes, ...change.removedNodes];
            return nodes.some((node) => node.nodeType !== 1 || !node.matches?.(OWN_SELECTOR));
          });
          if (meaningful) schedule();
        });
        observer.observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href", "src", "role", "aria-label", "data-iq-state"] });
        routeTimer = setInterval(() => {
          if (path !== doc.location.pathname) schedule();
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
        for (const [card, record] of records) {
          clearState(card, record);
          card.removeAttribute("data-iq-reviewed");
          card.removeAttribute("data-iq-owned");
        }
        records.clear();
        doc.documentElement?.removeAttribute("data-iq-shield");
      }
    };
  }

  // src/storage.js
  var KEY = "instaquiet.settings.v1";
  function createStorage() {
    if (typeof GM !== "undefined" && typeof GM.getValue === "function" && typeof GM.setValue === "function") {
      return {
        kind: "Userscripts",
        load: async () => normalizeSettings(await GM.getValue(KEY, {})),
        save: async (value) => {
          await GM.setValue(KEY, normalizeSettings(value));
        }
      };
    }
    const extensionStorage = globalThis.browser?.storage?.local ?? globalThis.chrome?.storage?.local;
    if (extensionStorage) {
      return {
        kind: "WebExtension",
        load: async () => normalizeSettings((await extensionStorage.get(KEY))[KEY]),
        save: async (value) => {
          await extensionStorage.set({ [KEY]: normalizeSettings(value) });
        }
      };
    }
    if (["localhost", "127.0.0.1"].includes(location.hostname)) {
      return {
        kind: "Local preview",
        load: async () => normalizeSettings(JSON.parse(localStorage.getItem(KEY) ?? "{}")),
        save: async (value) => localStorage.setItem(KEY, JSON.stringify(normalizeSettings(value)))
      };
    }
    throw new Error("לא נמצאה הרשאה לשמירת ההגדרות. בדוק שהקובץ מותקן בתוך Userscripts.");
  }

  // src/ui.js
  var SHIELD = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4.5 6v5.3c0 4.2 3.1 7.7 7.5 9.7 4.4-2 7.5-5.5 7.5-9.7V6L12 3Z" stroke="currentColor" stroke-width="1.7"/><path d="m8.5 12 2.3 2.3 4.7-4.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CSS2 = `
:host{all:initial!important;direction:inherit!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif!important;color-scheme:dark!important}:host([dir="rtl"]){direction:rtl!important}:host([dir="ltr"]){direction:ltr!important}
*{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;touch-action:manipulation}button:disabled{opacity:.55;cursor:wait}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #b5f3a8;outline-offset:3px}button,textarea,select{border-radius:13px}button{min-height:44px}svg{width:22px;height:22px;flex:none}h2,p{margin:0}label{display:block}.muted{color:#9fb1b0}.small{font-size:12px;line-height:1.7}
.launcher{position:fixed;z-index:2147483645;bottom:calc(86px + env(safe-area-inset-bottom,0px));left:12px;display:flex;align-items:center;gap:7px;padding:10px 13px;border:1px solid #579279;background:#183e34;color:#e7f9e8;box-shadow:0 6px 22px #0005;font-size:13px;font-weight:650;border-radius:100px}.launcher[aria-disabled="true"]{background:#303a3a;border-color:#687171;color:#d5dada}.count{display:grid;place-items:center;min-width:23px;height:23px;border-radius:50%;background:#b7f3aa;color:#16302b;font-size:12px}.backdrop{position:fixed;inset:0;z-index:2147483646;background:#040e12b8;backdrop-filter:blur(7px);display:flex;align-items:flex-end;justify-content:center;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom,0px));color:#eaf1ed}.backdrop[hidden]{display:none}.sheet{width:min(100%,510px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;background:#101d20;border:1px solid #34484a;border-radius:25px;box-shadow:0 22px 90px #0007;font-size:15px;line-height:1.55;direction:inherit}.handle{height:4px;width:37px;background:#526362;border-radius:20px;margin:10px auto 0}.head{padding:19px 22px 17px;display:flex;gap:13px;align-items:center;border-bottom:1px solid #2a3c3e}.brand{width:43px;height:46px;display:grid;place-items:center;color:#c0f6ab;background:#263f33;border-radius:14px}.brand svg{width:27px;height:27px}h2{font-size:22px;letter-spacing:-.7px;font-weight:700}.eyebrow{color:#a5b8b3;font-size:12px}.close{margin-inline-start:auto;border:0;background:#243336;color:#dce5df;font-size:25px;width:42px;min-height:42px;border-radius:50%}.body{padding:18px 22px 0}.status{display:flex;align-items:center;justify-content:space-between;gap:12px}.status label{display:flex;align-items:center;gap:11px;font-weight:650}.status input{width:42px;height:25px;accent-color:#b4ee9e;margin:0}.status-note{font-size:12px;color:#a5b8b3}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:17px 0 20px}.metric{background:#17292b;border:1px solid #2b4242;padding:13px 15px;border-radius:15px}.metric strong{font-size:27px;line-height:1;font-weight:550;display:block;color:#c1f5ac;margin-bottom:5px}.metric span{color:#aabcb8;font-size:12px}.field-label{font-size:14px;font-weight:650;margin-bottom:7px}.field-note{font-size:12px;color:#a5b8b3;margin-bottom:10px}.words{width:100%;height:150px;min-height:100px;resize:vertical;background:#091417;border:1px solid #385052;color:#eaf4eb;padding:12px 14px;line-height:1.6;font-size:16px;text-align:start;direction:auto}.under{display:flex;justify-content:space-between;gap:12px;font-size:12px;color:#9ab1a9;margin:6px 0 18px}.select{width:100%;padding:12px;background:#17292b;color:#eaf4eb;border:1px solid #385052;font-size:16px}.language{width:100%;padding:10px 12px;background:#17292b;color:#eaf4eb;border:1px solid #385052;font-size:14px;margin:0 0 15px}.whole{display:flex;align-items:center;gap:9px;margin:15px 0 17px;font-size:13px}.whole input{accent-color:#b7f3aa;width:18px;height:18px;flex:none}.note{background:#20322a;border:1px solid #3c5842;border-radius:13px;padding:11px 13px;font-size:12px;color:#c5d7c5;line-height:1.65}.tools{display:flex;gap:8px;margin:15px 0}.secondary{background:transparent;color:#c8dcd4;border:1px solid #3a5552;padding:8px 12px;font-size:12px}.tools button{flex:1}.debug{border-top:1px solid #2b3e40;color:#9fb3ae;font-size:12px;padding:13px 0}.debug summary{cursor:pointer;padding:5px 0}.debug pre{direction:ltr;text-align:left;white-space:pre-wrap;background:#091417;border-radius:10px;padding:12px;font:11px/1.6 ui-monospace,monospace;color:#a9d0c0}.footer{position:sticky;bottom:0;background:#101d20f5;backdrop-filter:blur(8px);border-top:1px solid #2b3e40;margin-top:5px;padding:13px 22px 17px}.message{min-height:20px;font-size:12px;color:#bad8b5;margin-bottom:8px}.message.error{color:#ffb4a5}.save{width:100%;border:0;background:#bef3a8;color:#132b21;font-size:15px;font-weight:750;padding:12px}.privacy{font-size:10px;color:#8ca39c;text-align:center;margin-top:10px}.file{display:none}.warning{color:#f0d2a1;font-size:12px;margin-top:12px}[hidden]{display:none!important}
@media(min-width:700px){.backdrop{align-items:center}.sheet{max-height:90dvh}.launcher{bottom:24px;left:24px}}
@media(prefers-reduced-motion:no-preference){.sheet{animation:arrive .18s ease-out}@keyframes arrive{from{transform:translateY(12px);opacity:.4}to{transform:translateY(0);opacity:1}}}
`;
  function mountUI({ getSettings, onSave, getStats, storageKind }) {
    const host = document.createElement("div");
    host.dataset.iqOwned = "ui";
    host.dataset.iqBuild = VERSION;
    host.id = "instaquiet-ui";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS2}</style>
    <button class="launcher" type="button" data-i18n-aria="openSettings" aria-expanded="false">${SHIELD}<span data-i18n="launcher"></span><span class="count">0</span></button>
    <div class="backdrop" hidden>
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="iq-title">
        <div class="handle"></div>
        <header class="head"><div class="brand">${SHIELD}</div><div><div class="eyebrow">INSTAQUIET · <span data-i18n="eyebrow"></span></div><h2 id="iq-title" data-i18n="title"></h2></div><button class="close" type="button" data-i18n-aria="close">×</button></header>
        <div class="body">
          <label for="iq-language" class="field-label" data-i18n="language"></label>
          <select id="iq-language" class="language"><option value="auto" data-i18n="languageAuto"></option><option value="he" data-i18n="languageHebrew"></option><option value="en" data-i18n="languageEnglish"></option></select>
          <div class="status"><label><input class="enabled" type="checkbox" role="switch"><span data-i18n="active"></span></label><span class="status-note" data-i18n="localOnly"></span></div>
          <div class="metrics"><div class="metric"><strong class="blocked">0</strong><span data-i18n="blocked"></span></div><div class="metric"><strong class="scanned">0</strong><span data-i18n="scanned"></span></div></div>
          <label for="iq-words" class="field-label" data-i18n="wordsLabel"></label>
          <p class="field-note" data-i18n="wordsNote"></p>
          <textarea id="iq-words" class="words" dir="auto" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="iq-word-note"></textarea>
          <div class="under" id="iq-word-note"><span class="word-count"></span><span data-i18n="matchHelp"></span></div>
          <label for="iq-mode" class="field-label" data-i18n="modeLabel"></label>
          <select id="iq-mode" class="select"><option value="cover" data-i18n="modeCover"></option><option value="blur" data-i18n="modeBlur"></option><option value="remove" data-i18n="modeRemove"></option></select>
          <label class="whole"><input type="checkbox" class="whole-words"><span data-i18n="wholeWords"></span></label>
          <div class="note" data-i18n="notice"></div>
          <p class="warning" hidden></p>
          <div class="tools"><button class="secondary import" type="button" data-i18n="import"></button><button class="secondary export" type="button" data-i18n="export"></button></div>
          <input class="file" type="file" accept=".json,application/json">
          <details class="debug"><summary data-i18n="diagnostics"></summary><pre class="diagnostics"></pre><button class="secondary reset" type="button" data-i18n="reset"></button></details>
        </div>
        <footer class="footer"><p class="message" role="status" aria-live="polite"></p><button class="save" type="button" data-i18n="save"></button><p class="privacy"><span data-i18n="privacy"></span> · InstaQuiet ${VERSION}</p></footer>
      </section>
    </div>`;
    document.documentElement.append(host);
    const $ = (selector) => root.querySelector(selector);
    const launcher = $(".launcher"), backdrop = $(".backdrop"), words = $(".words"), enabled = $(".enabled"), mode = $(".select"), whole = $(".whole-words"), languageSelect = $(".language");
    let previousFocus;
    function currentLanguage() {
      return resolveLanguage(languageSelect.value || getSettings().language, document.documentElement.lang, navigator.language);
    }
    function applyLanguage(language = currentLanguage()) {
      host.lang = language;
      host.dir = language === "he" ? "rtl" : "ltr";
      $(".sheet").dir = host.dir;
      root.querySelectorAll("[data-i18n]").forEach((element) => {
        element.textContent = t(language, element.dataset.i18n);
      });
      root.querySelectorAll("[data-i18n-aria]").forEach((element) => {
        element.setAttribute("aria-label", t(language, element.dataset.i18nAria));
      });
      countWords(language);
      return language;
    }
    function message(text, error = false) {
      $(".message").textContent = text;
      $(".message").classList.toggle("error", error);
    }
    function countWords(language = currentLanguage()) {
      try {
        $(".word-count").textContent = t(language, "wordCount", cleanWords(words.value.split(/\r?\n/)).length);
      } catch {
        $(".word-count").textContent = t(language, "wordLimit");
      }
    }
    function syncForm(settings = getSettings()) {
      languageSelect.value = settings.language;
      const language = applyLanguage(resolveLanguage(settings.language, document.documentElement.lang, navigator.language));
      words.value = settings.words.join("\n");
      enabled.checked = settings.enabled;
      mode.value = settings.mode;
      whole.checked = settings.wholeWords;
      countWords(language);
    }
    function open() {
      previousFocus = document.activeElement;
      syncForm();
      message("");
      update();
      backdrop.hidden = false;
      launcher.setAttribute("aria-expanded", "true");
      $(".close").focus({ preventScroll: true });
    }
    function close() {
      backdrop.hidden = true;
      launcher.setAttribute("aria-expanded", "false");
      (previousFocus?.isConnected ? previousFocus : launcher).focus({ preventScroll: true });
    }
    function update(stats = getStats()) {
      const settings = getSettings();
      const language = currentLanguage();
      $(".count").textContent = String(stats.blocked);
      launcher.dataset.active = String(settings.enabled);
      launcher.style.opacity = settings.enabled ? "1" : ".7";
      $(".blocked").textContent = String(stats.blocked);
      $(".scanned").textContent = String(stats.captions);
      const warning = $(".warning");
      warning.hidden = stats.supported && !(stats.posts > 0 && stats.captions === 0);
      warning.textContent = !stats.supported ? t(language, "unsupported") : t(language, "noCaptions");
      $(".diagnostics").textContent = `InstaQuiet ${VERSION}
${t(language, "storage")}: ${storageKind}
${t(language, "scope")}: ${stats.supported ? `${t(language, "homeFeed")} / ${t(language, "singlePost")}` : t(language, "inactive")}
${t(language, "postsDetected")}: ${stats.posts}
${t(language, "captionsRead")}: ${stats.captions}
${t(language, "postsBlocked")}: ${stats.blocked}
${t(language, "revealed")}: ${stats.revealed}
${t(language, "waiting")}: ${stats.waiting}
${t(language, "videosPaused")}: ${stats.pausedVideos}`;
    }
    launcher.addEventListener("click", open);
    $(".close").addEventListener("click", close);
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });
    root.addEventListener("keydown", (event) => {
      if (backdrop.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key === "Tab") {
        const focusables = [...$(".sheet").querySelectorAll('button, input:not([type="file"]), textarea, select, summary')].filter((el) => el.getClientRects().length && !el.disabled);
        const current = root.activeElement;
        const first = focusables[0], last = focusables.at(-1);
        if (event.shiftKey && current === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && current === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    words.addEventListener("input", () => countWords());
    languageSelect.addEventListener("change", () => {
      applyLanguage(resolveLanguage(languageSelect.value, document.documentElement.lang, navigator.language));
      message("");
      update();
    });
    $(".save").addEventListener("click", async () => {
      const button = $(".save");
      button.disabled = true;
      try {
        const next = { enabled: enabled.checked, words: cleanWords(words.value.split(/\r?\n/)), mode: mode.value, wholeWords: whole.checked, language: languageSelect.value };
        await onSave(next, { resetRevealed: true });
        syncForm();
        message(t(currentLanguage(), "saved"));
      } catch (error) {
        message(translateError(error, currentLanguage(), "saveError"), true);
      } finally {
        button.disabled = false;
      }
    });
    $(".reset").addEventListener("click", async () => {
      try {
        await onSave(getSettings(), { resetRevealed: true });
        message(t(currentLanguage(), "refreshed"));
      } catch (error) {
        message(translateError(error, currentLanguage(), "saveError"), true);
      }
    });
    $(".import").addEventListener("click", () => $(".file").click());
    $(".file").addEventListener("change", async (event) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > 1024 * 1024) throw new Error("הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.");
        const imported = importSettings(await file.text(), getSettings());
        syncForm(imported);
        message(t(currentLanguage(), "importReady"));
      } catch (error) {
        message(translateError(error, currentLanguage(), "importError"), true);
      } finally {
        input.value = "";
      }
    });
    $(".export").addEventListener("click", () => {
      const url = URL.createObjectURL(new Blob([exportSettings(getSettings())], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "instaquiet-settings.json";
      anchor.dataset.iqOwned = "download";
      anchor.style.display = "none";
      document.documentElement.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3e4);
      message(t(currentLanguage(), "exportReady"));
    });
    syncForm();
    update();
    return { update, destroy() {
      host.remove();
    } };
  }

  // src/main.js
  (async () => {
    const documentRoot = document.documentElement;
    if (window.top !== window.self || !documentRoot) return;
    const running = documentRoot.getAttribute("data-instaquiet-runtime");
    if (running && running.localeCompare(VERSION, void 0, { numeric: true }) >= 0) return;
    document.dispatchEvent(new Event("instaquiet-stop"));
    document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"], [data-iq-owned="error"]').forEach((node) => node.remove());
    documentRoot.setAttribute("data-instaquiet-runtime", VERSION);
    let cancelled = false;
    const stop = () => {
      cancelled = true;
      legacyObserver.disconnect();
      filter?.stop();
      ui?.destroy();
      shield.finish();
      shield.style.remove();
    };
    document.addEventListener("instaquiet-stop", stop, { once: true });
    const shield = bootstrapShield();
    const cleanupLegacy = () => document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"]').forEach((node) => {
      if (node.dataset.iqBuild !== VERSION) node.remove();
    });
    const legacyObserver = new MutationObserver(cleanupLegacy);
    legacyObserver.observe(documentRoot, { childList: true, subtree: true });
    let filter, ui;
    try {
      const storage = createStorage();
      let settings = normalizeSettings(await storage.load());
      if (!document.body) await new Promise((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
      if (cancelled) return;
      document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"]').forEach((node) => {
        if (node !== shield.style) node.remove();
      });
      if (!shield.style.isConnected) (document.head ?? document.documentElement).append(shield.style);
      filter = createInstagramFilter({ getSettings: () => settings, onChange: (stats) => ui?.update(stats) });
      ui = mountUI({
        getSettings: () => settings,
        getStats: () => filter.stats(),
        storageKind: storage.kind,
        onSave: async (next, options) => {
          const normalized = normalizeSettings(next);
          await storage.save(normalized);
          settings = normalized;
          filter.refresh(options);
          ui.update();
        }
      });
      filter.start();
      shield.finish();
    } catch (error) {
      legacyObserver.disconnect();
      documentRoot.removeAttribute("data-instaquiet-runtime");
      shield.finish();
      filter?.stop();
      ui?.destroy();
      console.error("[InstaQuiet] Initialization failed:", error);
      const language = resolveLanguage("auto", document.documentElement?.lang, navigator.language);
      if (!document.body) await new Promise((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
      const notice = document.createElement("button");
      notice.dataset.iqOwned = "error";
      notice.lang = language;
      notice.dir = language === "he" ? "rtl" : "ltr";
      notice.textContent = t(language, "initializationError");
      notice.style.cssText = "position:fixed;bottom:100px;left:12px;z-index:2147483646;padding:14px;background:#4d2525;color:white;border:1px solid #bd7777;border-radius:14px;font:14px sans-serif";
      notice.addEventListener("click", () => {
        notice.textContent = translateError(error, language, "installationError");
      });
      document.documentElement.append(notice);
    }
  })();
})();
