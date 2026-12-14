import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings, findMatch, importSettings, exportSettings } from '../src/core.js';

test('the exact caption and trailing-space settings from the reported bug match', () => {
  const settings = normalizeSettings({ words: ['Doomsday ', 'Marvel ', 'Avengers '] });
  assert.equal(findMatch('Doomsday Week begins', settings), 'Doomsday');
  assert.equal(findMatch('Avengers: Doomsday.', settings), 'Doomsday');
});
test('a bare keyword matches hashtags, case variants and a caption containing the phrase', () => {
  const settings = normalizeSettings({ words: ['Marvel', 'Avengers'] });
  assert.equal(findMatch('#marvel #mcu', settings), 'Marvel');
  assert.equal(findMatch('#AVENGERS', settings), 'Avengers');
  assert.equal(findMatch('A perfectly ordinary garden.', settings), null);
});
test('Hebrew, smart apostrophes and invisible formatting normalize consistently', () => {
  const settings = normalizeSettings({ words: ['פיצה ', "Doomsday's"] });
  assert.equal(findMatch('היום אכלתי פיצה בגינה', settings), 'פיצה');
  assert.equal(findMatch('Doomsday’s test', settings), "Doomsday's");
  assert.equal(findMatch('פי\u200bצה', settings), 'פיצה');
});
test('whole words still match hashtags but exclude longer unrelated words', () => {
  const settings = normalizeSettings({ words: ['cat', 'פיצה'], wholeWords: true });
  assert.equal(findMatch('A category', settings), null);
  assert.equal(findMatch('#cat', settings), 'cat');
  assert.equal(findMatch('פיצריה', settings), null);
  assert.equal(findMatch('זו פיצה!', settings), 'פיצה');
});
test('keywords are literal strings, and duplicates and blanks are removed', () => {
  const settings = normalizeSettings({ words: [' C++ ', 'c++', '', '  ', '[x]'] });
  assert.deepEqual(settings.words, ['C++', '[x]']);
  assert.equal(findMatch('A C++ example', settings), 'C++');
  assert.equal(findMatch('x alone', settings), null);
});
test('disabled and explicitly empty filters allow all captions', () => {
  assert.equal(findMatch('Marvel', normalizeSettings({ enabled: false })), null);
  assert.equal(findMatch('Marvel', normalizeSettings({ words: [] })), null);
});
test('imports the real Mutable schema and trims its trailing spaces', () => {
  const input = JSON.stringify({ groups: { default: { patterns: [{ patternType: 'keyword', word: 'Doomsday ', regex: {}, caseSensitive: false }, { patternType: 'keyword', word: '#marvel', regex: {} }] } } });
  const settings = importSettings(input, normalizeSettings({ mode: 'remove', enabled: false }));
  assert.deepEqual(settings.words, ['Doomsday', '#marvel']);
  assert.equal(settings.mode, 'remove');
  assert.equal(settings.enabled, false);
});
test('export/import preserves settings without interpreting page content as code', () => {
  const settings = normalizeSettings({ words: ['<img src=x onerror=alert(1)>'], mode: 'blur', wholeWords: true });
  assert.deepEqual(importSettings(exportSettings(settings)), settings);
  assert.throws(() => importSettings('{broken'), /JSON/);
  assert.throws(() => importSettings('{}'), /לייבא/);
  assert.throws(() => normalizeSettings({ words: Array(501).fill('x') }), /500/);
});
