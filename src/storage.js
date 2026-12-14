import { normalizeSettings } from './core.js';

const KEY = 'instaquiet.settings.v1';

// Only this application's preferences are accessed. No cookies or account data.
export function createStorage() {
  if (typeof GM !== 'undefined' && typeof GM.getValue === 'function' && typeof GM.setValue === 'function') {
    return {
      kind: 'Userscripts',
      load: async () => normalizeSettings(await GM.getValue(KEY, {})),
      save: async value => { await GM.setValue(KEY, normalizeSettings(value)); },
    };
  }
  const extensionStorage = globalThis.browser?.storage?.local ?? globalThis.chrome?.storage?.local;
  if (extensionStorage) {
    return {
      kind: 'WebExtension',
      load: async () => normalizeSettings((await extensionStorage.get(KEY))[KEY]),
      save: async value => { await extensionStorage.set({ [KEY]: normalizeSettings(value) }); },
    };
  }
  // A local preview can run without an installed extension; production bundles
  // always have GM or extension storage, and never use Instagram's localStorage.
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    return {
      kind: 'Local preview',
      load: async () => normalizeSettings(JSON.parse(localStorage.getItem(KEY) ?? '{}')),
      save: async value => localStorage.setItem(KEY, JSON.stringify(normalizeSettings(value))),
    };
  }
  throw new Error('לא נמצאה הרשאה לשמירת ההגדרות. בדוק שהקובץ מותקן בתוך Userscripts.');
}
