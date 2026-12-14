import { normalizeSettings } from './core.js';
import { bootstrapShield, createInstagramFilter } from './instagram.js';
import { createStorage } from './storage.js';
import { mountUI } from './ui.js';

(async () => {
  if (window.top !== window.self || document.getElementById('instaquiet-ui')) return;
  const shield = bootstrapShield();
  let filter, ui;
  try {
    const storage = createStorage();
    let settings = normalizeSettings(await storage.load());
    if (!document.body) await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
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
    shield.finish();
    filter?.stop(); ui?.destroy();
    console.error('[InstaQuiet] Initialization failed:', error);
    if (!document.body) await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    const notice = document.createElement('button');
    notice.dataset.iqOwned = 'error';
    notice.textContent = 'מסנן הפיד לא נטען · לחץ לפרטים';
    notice.style.cssText = 'position:fixed;bottom:100px;left:12px;z-index:2147483646;padding:14px;background:#4d2525;color:white;border:1px solid #bd7777;border-radius:14px;font:14px sans-serif';
    notice.addEventListener('click', () => { notice.textContent = error.message || 'בדוק את התקנת Userscripts ואת הרשאות התוסף.'; });
    document.documentElement.append(notice);
  }
})();
