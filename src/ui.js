import { cleanWords, exportSettings, importSettings, VERSION } from './core.js';

const SHIELD = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4.5 6v5.3c0 4.2 3.1 7.7 7.5 9.7 4.4-2 7.5-5.5 7.5-9.7V6L12 3Z" stroke="currentColor" stroke-width="1.7"/><path d="m8.5 12 2.3 2.3 4.7-4.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
:host{all:initial!important;direction:rtl!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif!important;color-scheme:dark!important}
*{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;touch-action:manipulation}button:disabled{opacity:.55;cursor:wait}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #b5f3a8;outline-offset:3px}button,textarea,select{border-radius:13px}button{min-height:44px}svg{width:22px;height:22px;flex:none}h2,p{margin:0}label{display:block}.muted{color:#9fb1b0}.small{font-size:12px;line-height:1.7}
.launcher{position:fixed;z-index:2147483645;bottom:calc(86px + env(safe-area-inset-bottom,0px));left:12px;display:flex;align-items:center;gap:7px;padding:10px 13px;border:1px solid #579279;background:#183e34;color:#e7f9e8;box-shadow:0 6px 22px #0005;font-size:13px;font-weight:650;border-radius:100px;direction:rtl}.launcher[aria-disabled="true"]{background:#303a3a;border-color:#687171;color:#d5dada}.count{display:grid;place-items:center;min-width:23px;height:23px;border-radius:50%;background:#b7f3aa;color:#16302b;font-size:12px}.backdrop{position:fixed;inset:0;z-index:2147483646;background:#040e12b8;backdrop-filter:blur(7px);display:flex;align-items:flex-end;justify-content:center;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom,0px));color:#eaf1ed}.backdrop[hidden]{display:none}.sheet{width:min(100%,510px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;background:#101d20;border:1px solid #34484a;border-radius:25px;box-shadow:0 22px 90px #0007;font-size:15px;line-height:1.55;direction:rtl}.handle{height:4px;width:37px;background:#526362;border-radius:20px;margin:10px auto 0}.head{padding:19px 22px 17px;display:flex;gap:13px;align-items:center;border-bottom:1px solid #2a3c3e}.brand{width:43px;height:46px;display:grid;place-items:center;color:#c0f6ab;background:#263f33;border-radius:14px}.brand svg{width:27px;height:27px}h2{font-size:22px;letter-spacing:-.7px;font-weight:700}.eyebrow{color:#a5b8b3;font-size:12px}.close{margin-inline-start:auto;border:0;background:#243336;color:#dce5df;font-size:25px;width:42px;min-height:42px;border-radius:50%}.body{padding:18px 22px 0}.status{display:flex;align-items:center;justify-content:space-between;gap:12px}.status label{display:flex;align-items:center;gap:11px;font-weight:650}.status input{width:42px;height:25px;accent-color:#b4ee9e;margin:0}.status-note{font-size:12px;color:#a5b8b3}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:17px 0 20px}.metric{background:#17292b;border:1px solid #2b4242;padding:13px 15px;border-radius:15px}.metric strong{font-size:27px;line-height:1;font-weight:550;display:block;color:#c1f5ac;margin-bottom:5px}.metric span{color:#aabcb8;font-size:12px}.field-label{font-size:14px;font-weight:650;margin-bottom:7px}.field-note{font-size:12px;color:#a5b8b3;margin-bottom:10px}.words{width:100%;height:150px;min-height:100px;resize:vertical;background:#091417;border:1px solid #385052;color:#eaf4eb;padding:12px 14px;line-height:1.6;font-size:16px;text-align:start;direction:auto}.under{display:flex;justify-content:space-between;gap:12px;font-size:12px;color:#9ab1a9;margin:6px 0 18px}.select{width:100%;padding:12px;background:#17292b;color:#eaf4eb;border:1px solid #385052;font-size:16px}.whole{display:flex;align-items:center;gap:9px;margin:15px 0 17px;font-size:13px}.whole input{accent-color:#b7f3aa;width:18px;height:18px;flex:none}.note{background:#20322a;border:1px solid #3c5842;border-radius:13px;padding:11px 13px;font-size:12px;color:#c5d7c5;line-height:1.65}.tools{display:flex;gap:8px;margin:15px 0}.secondary{background:transparent;color:#c8dcd4;border:1px solid #3a5552;padding:8px 12px;font-size:12px}.tools button{flex:1}.debug{border-top:1px solid #2b3e40;color:#9fb3ae;font-size:12px;padding:13px 0}.debug summary{cursor:pointer;padding:5px 0}.debug pre{direction:ltr;text-align:left;white-space:pre-wrap;background:#091417;border-radius:10px;padding:12px;font:11px/1.6 ui-monospace,monospace;color:#a9d0c0}.footer{position:sticky;bottom:0;background:#101d20f5;backdrop-filter:blur(8px);border-top:1px solid #2b3e40;margin-top:5px;padding:13px 22px 17px}.message{min-height:20px;font-size:12px;color:#bad8b5;margin-bottom:8px}.message.error{color:#ffb4a5}.save{width:100%;border:0;background:#bef3a8;color:#132b21;font-size:15px;font-weight:750;padding:12px}.privacy{font-size:10px;color:#8ca39c;text-align:center;margin-top:10px}.file{display:none}.warning{color:#f0d2a1;font-size:12px;margin-top:12px}[hidden]{display:none!important}
@media(min-width:700px){.backdrop{align-items:center}.sheet{max-height:90dvh}.launcher{bottom:24px;left:24px}}
@media(prefers-reduced-motion:no-preference){.sheet{animation:arrive .18s ease-out}@keyframes arrive{from{transform:translateY(12px);opacity:.4}to{transform:translateY(0);opacity:1}}}
`;

export function mountUI({ getSettings, onSave, getStats, storageKind }) {
  const host = document.createElement('div');
  host.dataset.iqOwned = 'ui';
  host.id = 'instaquiet-ui';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style>
    <button class="launcher" type="button" aria-label="פתח הגדרות מסנן הפיד" aria-expanded="false">${SHIELD}<span>מסנן הפיד</span><span class="count">0</span></button>
    <div class="backdrop" hidden>
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="iq-title" dir="rtl">
        <div class="handle"></div>
        <header class="head"><div class="brand">${SHIELD}</div><div><div class="eyebrow">INSTAQUIET · הפיד שלך, הבחירה שלך</div><h2 id="iq-title">מסנן הפיד</h2></div><button class="close" type="button" aria-label="סגור הגדרות">×</button></header>
        <div class="body">
          <div class="status"><label><input class="enabled" type="checkbox" role="switch" aria-label="הסינון פעיל"><span>הסינון פעיל</span></label><span class="status-note">מקומי במכשיר</span></div>
          <div class="metrics"><div class="metric"><strong class="blocked">0</strong><span>פוסטים מוסתרים כרגע</span></div><div class="metric"><strong class="scanned">0</strong><span>תיאורים נבדקו במסך הזה</span></div></div>
          <label for="iq-words" class="field-label">מה להוציא מהפיד?</label>
          <p class="field-note">מילה או ביטוי בכל שורה. כשיש התאמה בתיאור, כל הפוסט מסונן.</p>
          <textarea id="iq-words" class="words" dir="auto" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="iq-word-note"></textarea>
          <div class="under" id="iq-word-note"><span class="word-count"></span><span>עברית ואנגלית · רווחים מיותרים מנוקים</span></div>
          <label for="iq-mode" class="field-label">איך לסנן?</label>
          <select id="iq-mode" class="select"><option value="cover">להסתיר ולהשאיר כפתור חשיפה</option><option value="blur">לטשטש את הפוסט כולו</option><option value="remove">להעלים את הפוסט מהפיד</option></select>
          <label class="whole"><input type="checkbox" class="whole-words">התאמה למילים שלמות בלבד</label>
          <div class="note">הסינון מתבסס על תיאור הפוסט. הוא אינו מפענח טקסט מתוך תמונה או דיבור בסרטון. הודעות פרטיות ו־Stories אינם נסרקים.</div>
          <p class="warning" hidden></p>
          <div class="tools"><button class="secondary import" type="button">ייבוא מ־Mutable / מקובץ</button><button class="secondary export" type="button">ייצוא ההגדרות</button></div>
          <input class="file" type="file" accept=".json,application/json">
          <details class="debug"><summary>מצב המסנן ופרטי אבחון</summary><pre class="diagnostics"></pre><button class="secondary reset" type="button">סנן שוב גם פוסטים שחשפתי</button></details>
        </div>
        <footer class="footer"><p class="message" role="status" aria-live="polite"></p><button class="save" type="button">שמירת ההגדרות</button><p class="privacy">ללא חשבון נוסף · ללא שליחת תוכן לשרת · InstaQuiet ${VERSION}</p></footer>
      </section>
    </div>`;
  document.documentElement.append(host);
  const $ = selector => root.querySelector(selector);
  const launcher = $('.launcher'), backdrop = $('.backdrop'), words = $('.words'), enabled = $('.enabled'), mode = $('.select'), whole = $('.whole-words');
  let previousFocus;

  function message(text, error = false) {
    $('.message').textContent = text;
    $('.message').classList.toggle('error', error);
  }
  function countWords() {
    try { $('.word-count').textContent = `${cleanWords(words.value.split(/\r?\n/)).length} ביטויים`; }
    catch { $('.word-count').textContent = 'בדוק את אורך הרשימה'; }
  }
  function syncForm(settings = getSettings()) {
    words.value = settings.words.join('\n');
    enabled.checked = settings.enabled;
    mode.value = settings.mode;
    whole.checked = settings.wholeWords;
    countWords();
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
    $('.count').textContent = String(stats.blocked);
    launcher.dataset.active = String(settings.enabled);
    launcher.style.opacity = settings.enabled ? '1' : '.7';
    $('.blocked').textContent = String(stats.blocked);
    $('.scanned').textContent = String(stats.captions);
    const warning = $('.warning');
    warning.hidden = stats.supported && !(stats.posts > 0 && stats.captions === 0);
    warning.textContent = !stats.supported ? 'בגרסה הזו הסינון פועל בפיד הראשי ובדף של פוסט בודד. הוא אינו פעיל במסך הנוכחי.' : 'נמצאו פוסטים, אבל עדיין לא זוהו תיאורים לקריאה.';
    $('.diagnostics').textContent = `InstaQuiet ${VERSION}\nStorage: ${storageKind}\nScope: ${stats.supported ? 'feed / single post' : 'inactive'}\nPosts detected: ${stats.posts}\nCaptions read: ${stats.captions}\nPosts blocked: ${stats.blocked}\nRevealed: ${stats.revealed}\nWaiting for captions: ${stats.waiting}\nVideos paused: ${stats.pausedVideos}`;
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
  words.addEventListener('input', countWords);
  $('.save').addEventListener('click', async () => {
    const button = $('.save');
    button.disabled = true;
    try {
      const next = { enabled: enabled.checked, words: cleanWords(words.value.split(/\r?\n/)), mode: mode.value, wholeWords: whole.checked };
      await onSave(next, { resetRevealed: true });
      syncForm();
      message('נשמר. הפוסטים בעמוד נבדקו מחדש.');
    } catch (error) { message(error.message || 'שמירת ההגדרות נכשלה.', true); }
    finally { button.disabled = false; }
  });
  $('.reset').addEventListener('click', async () => {
    try { await onSave(getSettings(), { resetRevealed: true }); message('הפוסטים נבדקו מחדש.'); }
    catch (error) { message(error.message, true); }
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
      message('הקובץ נטען. לחץ על שמירת ההגדרות כדי להחיל אותו.');
    } catch (error) { message(error.message, true); }
    finally { input.value = ''; }
  });
  $('.export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([exportSettings(getSettings())], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'instaquiet-settings.json';
    anchor.dataset.iqOwned = 'download'; anchor.style.display = 'none';
    document.documentElement.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    message('קובץ ההגדרות השמורות מוכן להורדה.');
  });
  syncForm(); update();
  return { update, destroy() { host.remove(); } };
}
