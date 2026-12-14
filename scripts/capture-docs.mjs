import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from './serve.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = root + 'docs/images/';
await mkdir(output, { recursive: true });
let html = await readFile(root + 'demo/index.html', 'utf8');
html = html.replace('<html lang="he" dir="rtl">', '<html lang="en" dir="ltr">')
  .replace(/<title>.*?<\/title>/, '<title>InstaQuiet — English interface demo</title>')
  .replace(/<section class="intro">[\s\S]*?<\/section>/, '<section class="intro"><span class="kicker">YOUR FEED. YOUR RULES.</span><h1>Choose what stays in view.</h1><p>Filter entire posts by caption keywords.</p></section>')
  .replace('הדגמה מקומית', 'Local demo')
  .replace(/<article id="hashtag-post">[\s\S]*?<\/article>/, '')
  .replace(/<article id="safe-hebrew">[\s\S]*?<\/article>/, '')
  .replace(/<div class="comments"[\s\S]*?<\/div>/, '')
  .replace(/<script>\s*let count[\s\S]*?<\/script>/, '')
  .replace(/alt="[^"]*"/g, 'alt="Synthetic demo artwork"')
  .replace('Doomsday Week begins. This is a synthetic test caption, with no plot details.', 'Avengers: Doomsday — a film discussion. Synthetic demo content with no plot details.');
const safe = html.match(/<article id="safe-post">[\s\S]*?<\/article>/)[0];
html = html.replace(safe, '').replace('</main>', safe + '</main>');
const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(base + '/', route => route.fulfill({ contentType: 'text/html', body: html }));
  await page.addInitScript(() => localStorage.setItem('instaquiet.settings.v1', JSON.stringify({ enabled: false, words: ['Marvel', 'Avengers', 'Doomsday', 'MCU'], mode: 'blur', language: 'en' })));
  await page.goto(base);
  const ui = page.locator('#instaquiet-ui');
  await ui.waitFor({ state: 'attached' });
  await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  const capture = filename => page.screenshot({ path: output + filename, animations: 'disabled' });
  await capture('unfiltered-post-focus.png');
  const open = () => page.getByRole('button', { name: 'Open feed filter settings' }).click();
  const save = async () => {
    await page.getByRole('button', { name: 'Save settings', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Saved.' }).waitFor();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await page.evaluate(() => scrollTo(0, 0));
  };
  await open();
  await page.getByRole('switch', { name: 'Filtering is on' }).check();
  await save();
  assert.equal(await page.locator('[data-iq-blur-overlay]').count(), 1);
  assert.equal(await page.locator('[data-iq-placeholder]').count(), 0);
  await capture('filtered-post-focus.png');
  await open();
  await ui.locator('.sheet').evaluate(element => element.scrollTop = 0);
  await capture('settings-english.png');
  await ui.locator('.sheet').evaluate(element => element.scrollTop = 440);
  await capture('filter-modes-english.png');
  await page.getByLabel('How should a match appear?').selectOption('cover');
  await save();
  assert.equal(await page.locator('[data-iq-placeholder]').count(), 1);
  await capture('hidden-post-english.png');
  assert.deepEqual(errors, []);
  console.log('Captured five English screenshots from the current userscript.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
