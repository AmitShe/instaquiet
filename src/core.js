export const VERSION = '0.1.0';
export const DEFAULTS = Object.freeze({
  enabled: true,
  words: ['Marvel', 'Avengers', 'Doomsday', 'MCU'],
  mode: 'cover',
  wholeWords: false,
  language: 'auto',
});

export function normalizeText(value) {
  return String(value ?? '').normalize('NFKC')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
}

export function cleanWords(words) {
  if (!Array.isArray(words)) throw new Error('רשימת המילים אינה תקינה.');
  if (words.length > 500) throw new Error('אפשר להוסיף עד 500 מילים וביטויים.');
  const seen = new Set();
  return words.flatMap(value => {
    if (typeof value !== 'string') throw new Error('כל ביטוי צריך להיות טקסט.');
    const word = value.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g, '').trim();
    if (word.length > 200) throw new Error('כל ביטוי יכול להכיל עד 200 תווים.');
    const key = normalizeText(word);
    if (!key || seen.has(key)) return [];
    seen.add(key);
    return [word];
  });
}

export function normalizeSettings(value = {}) {
  return {
    enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULTS.enabled,
    words: cleanWords(Array.isArray(value.words) ? value.words : DEFAULTS.words),
    mode: ['cover', 'blur', 'remove'].includes(value.mode) ? value.mode : DEFAULTS.mode,
    wholeWords: value.wholeWords === true,
    language: ['auto', 'he', 'en'].includes(value.language) ? value.language : DEFAULTS.language,
  };
}

const letter = /[\p{L}\p{N}_]/u;
export function findMatch(text, settings) {
  const caption = normalizeText(text);
  if (!settings.enabled || !caption) return null;
  for (const word of settings.words) {
    const needle = normalizeText(word);
    if (!needle) continue;
    let offset = caption.indexOf(needle);
    while (offset !== -1) {
      const before = Array.from(caption.slice(0, offset)).at(-1) ?? '';
      const after = Array.from(caption.slice(offset + needle.length))[0] ?? '';
      if (!settings.wholeWords || (!letter.test(before) && !letter.test(after))) return word;
      offset = caption.indexOf(needle, offset + 1);
    }
  }
  return null;
}

export function importSettings(text, current = DEFAULTS) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('הקובץ אינו קובץ JSON תקין.'); }
  if (!value || typeof value !== 'object') throw new Error('מבנה הקובץ אינו נתמך.');
  if (value.format === 'instaquiet' && value.version === 1 && Array.isArray(value.settings?.words)) {
    return normalizeSettings(value.settings);
  }
  if (value.groups && typeof value.groups === 'object') {
    const patterns = Object.values(value.groups).flatMap(group => Array.isArray(group?.patterns) ? group.patterns : []);
    if (patterns.some(pattern => pattern.patternType !== 'keyword' || typeof pattern.word !== 'string')) {
      throw new Error('ייבוא מ־Mutable תומך במילות מפתח בלבד.');
    }
    return normalizeSettings({ ...current, words: patterns.map(pattern => pattern.word) });
  }
  throw new Error('אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.');
}

export function exportSettings(settings) {
  return JSON.stringify({ format: 'instaquiet', version: 1, settings: normalizeSettings(settings) }, null, 2);
}
