import { normalizeSettings, VERSION } from './core.js';
import { bootstrapShield, createInstagramFilter } from './instagram.js';
import { createStorage } from './storage.js';
import { mountUI } from './ui.js';
import { resolveLanguage, t, translateError } from './i18n.js';

(async () => {
  const documentRoot = document.documentElement;
  if (window.top !== window.self || !documentRoot) return;
  const running = documentRoot.getAttribute('data-instaquiet-runtime');
  if (running && running.localeCompare(VERSION, undefined, { numeric: true }) >= 0) return;
  document.dispatchEvent(new Event('instaquiet-stop'));
  document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"], [data-iq-owned="error"]').forEach(node => node.remove());
  // Reserve the page synchronously before awaiting storage. Multiple installed
  // copies (or both a userscript and extension) can otherwise race at startup.
  documentRoot.setAttribute('data-instaquiet-runtime', VERSION);
  let cancelled = false;
  const stop = () => { cancelled = true; legacyObserver.disconnect(); filter?.stop(); ui?.destroy(); shield.finish(); shield.style.remove(); };
  document.addEventListener('instaquiet-stop', stop, { once: true });
  const shield = bootstrapShield();
  const cleanupLegacy = () => document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"]').forEach(node => {
    if (node.dataset.iqBuild !== VERSION) node.remove();
  });
  const legacyObserver = new MutationObserver(cleanupLegacy);
  legacyObserver.observe(documentRoot, { childList: true, subtree: true });
  let filter, ui;
  try {
    const storage = createStorage();
    let settings = normalizeSettings(await storage.load());
    if (!document.body) await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    if (cancelled) return;
    // A legacy build may have completed its asynchronous startup meanwhile.
    document.querySelectorAll('[data-iq-owned="ui"], [data-iq-owned="style"], [data-iq-owned="placeholder"], [data-iq-owned="overlay"]').forEach(node => { if (node !== shield.style) node.remove(); });
    if (!shield.style.isConnected) (document.head ?? document.documentElement).append(shield.style);
    filter = createInstagramFilter({ getSettings: () => settings, onChange: stats => ui?.update(stats) });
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
      },
    });
    filter.start();
    shield.finish();
  } catch (error) {
    legacyObserver.disconnect();
    documentRoot.removeAttribute('data-instaquiet-runtime');
    shield.finish();
    filter?.stop(); ui?.destroy();
    console.error('[InstaQuiet] Initialization failed:', error);
    const language = resolveLanguage('auto', document.documentElement?.lang, navigator.language);
    if (!document.body) await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    const notice = document.createElement('button');
    notice.dataset.iqOwned = 'error';
    notice.lang = language;
    notice.dir = language === 'he' ? 'rtl' : 'ltr';
    notice.textContent = t(language, 'initializationError');
    notice.style.cssText = 'position:fixed;bottom:100px;left:12px;z-index:2147483646;padding:14px;background:#4d2525;color:white;border:1px solid #bd7777;border-radius:14px;font:14px sans-serif';
    notice.addEventListener('click', () => { notice.textContent = translateError(error, language, 'installationError'); });
    document.documentElement.append(notice);
  }
})();
