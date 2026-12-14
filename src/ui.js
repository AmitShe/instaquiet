import { cleanWords, exportSettings, importSettings, VERSION } from './core.js';
import { resolveLanguage, t, translateError } from './i18n.js';

const SHIELD = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4.5 6v5.3c0 4.2 3.1 7.7 7.5 9.7 4.4-2 7.5-5.5 7.5-9.7V6L12 3Z" stroke="currentColor" stroke-width="1.7"/><path d="m8.5 12 2.3 2.3 4.7-4.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
:host{all:initial!important;direction:inherit!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif!important;color-scheme:dark!important}:host([dir="rtl"]){direction:rtl!important}:host([dir="ltr"]){direction:ltr!important}
*{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;touch-action:manipulation}button:disabled{opacity:.55;cursor:wait}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #b5f3a8;outline-offset:3px}button,textarea,select{border-radius:13px}button{min-height:44px}svg{width:22px;height:22px;flex:none}h2,p{margin:0}label{display:block}.muted{color:#9fb1b0}.small{font-size:12px;line-height:1.7}
.launcher{position:fixed;z-index:2147483645;bottom:calc(86px + env(safe-area-inset-bottom,0px));left:12px;display:flex;align-items:center;gap:7px;padding:10px 13px;border:1px solid #579279;background:#183e34;color:#e7f9e8;box-shadow:0 6px 22px #0005;font-size:13px;font-weight:650;border-radius:100px}.launcher[aria-disabled="true"]{background:#303a3a;border-color:#687171;color:#d5dada}.count{display:grid;place-items:center;min-width:23px;height:23px;border-radius:50%;background:#b7f3aa;color:#16302b;font-size:12px}.backdrop{position:fixed;inset:0;z-index:2147483646;background:#040e12b8;backdrop-filter:blur(7px);display:flex;align-items:flex-end;justify-content:center;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom,0px));color:#eaf1ed}.backdrop[hidden]{display:none}.sheet{width:min(100%,510px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;background:#101d20;border:1px solid #34484a;border-radius:25px;box-shadow:0 22px 90px #0007;font-size:15px;line-height:1.55;direction:inherit}.handle{height:4px;width:37px;background:#526362;border-radius:20px;margin:10px auto 0}.head{padding:19px 22px 17px;display:flex;gap:13px;align-items:center;border-bottom:1px solid #2a3c3e}.brand{width:43px;height:46px;display:grid;place-items:center;color:#c0f6ab;background:#263f33;border-radius:14px}.brand svg{width:27px;height:27px}h2{font-size:22px;letter-spacing:-.7px;font-weight:700}.eyebrow{color:#a5b8b3;font-size:12px}.close{margin-inline-start:auto;border:0;background:#243336;color:#dce5df;font-size:25px;width:42px;min-height:42px;border-radius:50%}.body{padding:18px 22px 0}.status{display:flex;align-items:center;justify-content:space-between;gap:12px}.status label{display:flex;align-items:center;gap:11px;font-weight:650}.status input{width:42px;height:25px;accent-color:#b4ee9e;margin:0}.status-note{font-size:12px;color:#a5b8b3}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:17px 0 20px}.metric{background:#17292b;border:1px solid #2b4242;padding:13px 15px;border-radius:15px}.metric strong{font-size:27px;line-height:1;font-weight:550;display:block;color:#c1f5ac;margin-bottom:5px}.metric span{color:#aabcb8;font-size:12px}.field-label{font-size:14px;font-weight:650;margin-bottom:7px}.field-note{font-size:12px;color:#a5b8b3;margin-bottom:10px}.words{width:100%;height:150px;min-height:100px;resize:vertical;background:#091417;border:1px solid #385052;color:#eaf4eb;padding:12px 14px;line-height:1.6;font-size:16px;text-align:start;direction:auto}.under{display:flex;justify-content:space-between;gap:12px;font-size:12px;color:#9ab1a9;margin:6px 0 18px}.select{width:100%;padding:12px;background:#17292b;color:#eaf4eb;border:1px solid #385052;font-size:16px}.language{width:100%;padding:10px 12px;background:#17292b;color:#eaf4eb;border:1px solid #385052;font-size:14px;margin:0 0 15px}.whole{display:flex;align-items:center;gap:9px;margin:15px 0 17px;font-size:13px}.whole input{accent-color:#b7f3aa;width:18px;height:18px;flex:none}.note{background:#20322a;border:1px solid #3c5842;border-radius:13px;padding:11px 13px;font-size:12px;color:#c5d7c5;line-height:1.65}.tools{display:flex;gap:8px;margin:15px 0}.secondary{background:transparent;color:#c8dcd4;border:1px solid #3a5552;padding:8px 12px;font-size:12px}.tools button{flex:1}.debug{border-top:1px solid #2b3e40;color:#9fb3ae;font-size:12px;padding:13px 0}.debug summary{cursor:pointer;padding:5px 0}.debug pre{direction:ltr;text-align:left;white-space:pre-wrap;background:#091417;border-radius:10px;padding:12px;font:11px/1.6 ui-monospace,monospace;color:#a9d0c0}.footer{position:sticky;bottom:0;background:#101d20f5;backdrop-filter:blur(8px);border-top:1px solid #2b3e40;margin-top:5px;padding:13px 22px 17px}.message{min-height:20px;font-size:12px;color:#bad8b5;margin-bottom:8px}.message.error{color:#ffb4a5}.save{width:100%;border:0;background:#bef3a8;color:#132b21;font-size:15px;font-weight:750;padding:12px}.privacy{font-size:10px;color:#8ca39c;text-align:center;margin-top:10px}.file{display:none}.warning{color:#f0d2a1;font-size:12px;margin-top:12px}[hidden]{display:none!important}
@media(min-width:700px){.backdrop{align-items:center}.sheet{max-height:90dvh}.launcher{bottom:24px;left:24px}}
@media(prefers-reduced-motion:no-preference){.sheet{animation:arrive .18s ease-out}@keyframes arrive{from{transform:translateY(12px);opacity:.4}to{transform:translateY(0);opacity:1}}}
`;

export function mountUI({ getSettings, onSave, getStats, storageKind }) {
  const host = document.createElement('div');
  host.dataset.iqOwned = 'ui';
  host.dataset.iqBuild = VERSION;
  host.id = 'instaquiet-ui';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style>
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
  const $ = selector => root.querySelector(selector);
  const launcher = $('.launcher'), backdrop = $('.backdrop'), words = $('.words'), enabled = $('.enabled'), mode = $('.select'), whole = $('.whole-words'), languageSelect = $('.language');
  let previousFocus;

  function currentLanguage() {
    return resolveLanguage(languageSelect.value || getSettings().language, document.documentElement.lang, navigator.language);
  }
  function applyLanguage(language = currentLanguage()) {
    host.lang = language;
    host.dir = language === 'he' ? 'rtl' : 'ltr';
    $('.sheet').dir = host.dir;
    root.querySelectorAll('[data-i18n]').forEach(element => {
      element.textContent = t(language, element.dataset.i18n);
    });
    root.querySelectorAll('[data-i18n-aria]').forEach(element => {
      element.setAttribute('aria-label', t(language, element.dataset.i18nAria));
    });
    countWords(language);
    return language;
  }

  function message(text, error = false) {
    $('.message').textContent = text;
    $('.message').classList.toggle('error', error);
  }
  function countWords(language = currentLanguage()) {
    try { $('.word-count').textContent = t(language, 'wordCount', cleanWords(words.value.split(/\r?\n/)).length); }
    catch { $('.word-count').textContent = t(language, 'wordLimit'); }
  }
  function syncForm(settings = getSettings()) {
    languageSelect.value = settings.language;
    const language = applyLanguage(resolveLanguage(settings.language, document.documentElement.lang, navigator.language));
    words.value = settings.words.join('\n');
    enabled.checked = settings.enabled;
    mode.value = settings.mode;
    whole.checked = settings.wholeWords;
    countWords(language);
  }
  function open() {
    previousFocus = document.activeElement;
    syncForm(); message(''); update();
    backdrop.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    $('.close').focus({ preventScroll: true });
  }
  function close() {
    backdrop.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    (previousFocus?.isConnected ? previousFocus : launcher).focus({ preventScroll: true });
  }
  function update(stats = getStats()) {
    const settings = getSettings();
    const language = currentLanguage();
    $('.count').textContent = String(stats.blocked);
    launcher.dataset.active = String(settings.enabled);
    launcher.style.opacity = settings.enabled ? '1' : '.7';
    $('.blocked').textContent = String(stats.blocked);
    $('.scanned').textContent = String(stats.captions);
    const warning = $('.warning');
    warning.hidden = stats.supported && !(stats.posts > 0 && stats.captions === 0);
    warning.textContent = !stats.supported ? t(language, 'unsupported') : t(language, 'noCaptions');
    $('.diagnostics').textContent = `InstaQuiet ${VERSION}\n${t(language, 'storage')}: ${storageKind}\n${t(language, 'scope')}: ${stats.supported ? `${t(language, 'homeFeed')} / ${t(language, 'singlePost')}` : t(language, 'inactive')}\n${t(language, 'postsDetected')}: ${stats.posts}\n${t(language, 'captionsRead')}: ${stats.captions}\n${t(language, 'postsBlocked')}: ${stats.blocked}\n${t(language, 'revealed')}: ${stats.revealed}\n${t(language, 'waiting')}: ${stats.waiting}\n${t(language, 'videosPaused')}: ${stats.pausedVideos}`;
  }

  launcher.addEventListener('click', open);
  $('.close').addEventListener('click', close);
  backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
  root.addEventListener('keydown', event => {
    if (backdrop.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'Tab') {
      const focusables = [...$('.sheet').querySelectorAll('button, input:not([type="file"]), textarea, select, summary')].filter(el => el.getClientRects().length && !el.disabled);
      const current = root.activeElement;
      const first = focusables[0], last = focusables.at(-1);
      if (event.shiftKey && current === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && current === last) { event.preventDefault(); first.focus(); }
    }
  });
  words.addEventListener('input', () => countWords());
  languageSelect.addEventListener('change', () => {
    applyLanguage(resolveLanguage(languageSelect.value, document.documentElement.lang, navigator.language));
    message('');
    update();
  });
  $('.save').addEventListener('click', async () => {
    const button = $('.save');
    button.disabled = true;
    try {
      const next = { enabled: enabled.checked, words: cleanWords(words.value.split(/\r?\n/)), mode: mode.value, wholeWords: whole.checked, language: languageSelect.value };
      await onSave(next, { resetRevealed: true });
      syncForm();
      message(t(currentLanguage(), 'saved'));
    } catch (error) { message(translateError(error, currentLanguage(), 'saveError'), true); }
    finally { button.disabled = false; }
  });
  $('.reset').addEventListener('click', async () => {
    try { await onSave(getSettings(), { resetRevealed: true }); message(t(currentLanguage(), 'refreshed')); }
    catch (error) { message(translateError(error, currentLanguage(), 'saveError'), true); }
  });
  $('.import').addEventListener('click', () => $('.file').click());
  $('.file').addEventListener('change', async event => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new Error('הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.');
      const imported = importSettings(await file.text(), getSettings());
      syncForm(imported);
      message(t(currentLanguage(), 'importReady'));
    } catch (error) { message(translateError(error, currentLanguage(), 'importError'), true); }
    finally { input.value = ''; }
  });
  $('.export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([exportSettings(getSettings())], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'instaquiet-settings.json';
    anchor.dataset.iqOwned = 'download'; anchor.style.display = 'none';
    document.documentElement.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    message(t(currentLanguage(), 'exportReady'));
  });
  syncForm(); update();
  return { update, destroy() { host.remove(); } };
}
