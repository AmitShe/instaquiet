import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from '../scripts/serve.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(root + 'test-results', { recursive: true });
const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const engine = process.env.INSTAQUIET_ENGINE ?? 'chromium';
const driver = engine === 'webkit' ? webkit : chromium;
const browser = await driver.launch(engine === 'webkit' ? { headless: true } : { channel: 'chrome', headless: true });
const failures = [];
let passed = 0;

async function scenario(name, run) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (!req.url().startsWith(base) && !req.url().startsWith('data:') && !req.url().startsWith('blob:')) external.push(req.url()); });
  try {
    await page.goto(base);
    await page.locator('#instaquiet-ui').waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.querySelector('#blocked-post')?.dataset.iqState === 'cover');
    await run(page);
    assert.deepEqual(errors, [], 'no page errors');
    assert.deepEqual(external, [], 'no external network requests');
    console.log(`PASS ${engine}: ${name}`);
    passed++;
  } catch (error) {
    failures.push({ name, error: error.stack });
    await page.screenshot({ path: root + `test-results/failure-${engine}-${failures.length}.png`, fullPage: true }).catch(() => {});
    console.error(`FAIL ${engine}: ${name}\n${error.stack}`);
  } finally { await context.close(); }
}

async function openPanel(page) { await page.getByRole('button', { name: 'פתח הגדרות מסנן הפיד' }).click(); }
async function save(page) {
  await page.getByRole('button', { name: 'שמירת ההגדרות', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'נשמר.' }).waitFor();
}
async function closePanel(page) { await page.getByRole('button', { name: 'סגור הגדרות' }).click(); }
async function waitState(page, id, state) {
  await page.waitForFunction(({ id, state }) => (document.getElementById(id)?.getAttribute('data-iq-state') ?? null) === state, { id, state });
}

try {
  await scenario('whole card is hidden, including its image; a matching comment does not hide a safe neighbor', async page => {
    assert.equal(await page.locator('#blocked-post').isVisible(), false);
    assert.equal(await page.locator('#blocked-post img').isVisible(), false);
    assert.equal(await page.locator('#hashtag-post').isVisible(), false);
    assert.equal(await page.locator('#safe-post').isVisible(), true);
    assert.equal(await page.locator('#safe-hebrew').isVisible(), true);
    assert.equal(await page.locator('[data-iq-placeholder]').count(), 2);
    await openPanel(page);
    assert.equal(await page.locator('#instaquiet-ui').locator('.blocked').innerText(), '2');
    assert.equal(await page.locator('#instaquiet-ui').locator('.scanned').innerText(), '4');
    await page.screenshot({ path: root + `test-results/settings-${engine}.png`, animations: 'disabled' });
    await closePanel(page);
    await page.screenshot({ path: root + `test-results/feed-${engine}.png`, fullPage: true, animations: 'disabled' });
  });

  await scenario('temporary reveal restores the complete post, but resets when the same card is reused', async page => {
    await page.locator('#blocked-post').evaluate(el => el.previousElementSibling.querySelector('button').click());
    await waitState(page, 'blocked-post', null);
    assert.equal(await page.locator('#blocked-post img').isVisible(), true);
    await page.locator('#blocked-post').evaluate(el => {
      el.querySelector('.timestamp a').setAttribute('href', '/p/NEWCONTENT/');
      el.querySelector('.caption span').textContent = 'Marvel: a different post in this same node.';
    });
    await waitState(page, 'blocked-post', 'cover');
    assert.equal(await page.locator('#blocked-post img').isVisible(), false);
  });

  await scenario('new posts, descriptions arriving after the grace period, and recycled cards are rescanned', async page => {
    await page.locator('#append').click();
    await waitState(page, 'dynamic-1', 'cover');
    await page.locator('#delayed').click();
    await waitState(page, 'delayed-2', 'cover');
    await page.locator('#recycle').click();
    await waitState(page, 'safe-post', 'cover');
  });

  await scenario('saving a different filter restores old matches and filters Hebrew captions; settings survive reload', async page => {
    await openPanel(page);
    await page.getByLabel('מה להוציא מהפיד?').fill(' גינה \nגינה\n ');
    await save(page);
    await closePanel(page);
    await waitState(page, 'blocked-post', null);
    await waitState(page, 'safe-hebrew', 'cover');
    await page.reload();
    await waitState(page, 'safe-hebrew', 'cover');
    assert.equal(await page.locator('#blocked-post').isVisible(), true);
    await openPanel(page);
    assert.equal(await page.getByLabel('מה להוציא מהפיד?').inputValue(), 'גינה');
  });

  await scenario('disable restores cards, remove leaves no placeholder, and blur shows a sharp overlay over blurred post content', async page => {
    await openPanel(page);
    await page.getByRole('switch', { name: 'הסינון פעיל' }).uncheck();
    await save(page);
    await closePanel(page);
    assert.equal(await page.locator('#blocked-post').isVisible(), true);
    assert.equal(await page.locator('[data-iq-placeholder]').count(), 0);
    await openPanel(page);
    await page.getByRole('switch', { name: 'הסינון פעיל' }).check();
    await page.getByLabel('איך לסנן?').selectOption('remove');
    await save(page);
    await closePanel(page);
    await waitState(page, 'blocked-post', 'remove');
    assert.equal(await page.locator('[data-iq-placeholder]').count(), 0);
    await openPanel(page);
    await page.getByLabel('איך לסנן?').selectOption('blur');
    await save(page);
    await closePanel(page);
    await waitState(page, 'blocked-post', 'blur');
    assert.equal(await page.locator('#blocked-post header').evaluate(el => getComputedStyle(el).filter), 'blur(18px)');
    assert.equal(await page.locator('#blocked-post header').evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    assert.equal(await page.locator('#blocked-post [data-iq-blur-overlay]').isVisible(), true);
    assert.equal(await page.locator('#blocked-post [data-iq-blur-overlay]').evaluate(el => getComputedStyle(el).filter), 'none');
  });

  await scenario('imports the reported Mutable settings and trims spaces before matching', async page => {
    await openPanel(page);
    await page.locator('#instaquiet-ui').locator('input[type=file]').setInputFiles({
      name: 'mutable.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ groups: { default: { patterns: [{ patternType: 'keyword', word: 'Doomsday ', regex: {}, caseSensitive: false }] } } })),
    });
    await page.getByRole('status').filter({ hasText: 'הקובץ נטען' }).waitFor();
    assert.equal(await page.getByLabel('מה להוציא מהפיד?').inputValue(), 'Doomsday');
    await save(page);
    await closePanel(page);
    await waitState(page, 'hashtag-post', null);
    await waitState(page, 'blocked-post', 'cover');
  });

  await scenario('export downloads saved preferences as valid JSON', async page => {
    await openPanel(page);
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'ייצוא ההגדרות', exact: true }).click();
    const file = await downloaded;
    const data = JSON.parse(await readFile(await file.path(), 'utf8'));
    assert.equal(data.format, 'instaquiet');
    assert.deepEqual(data.settings.words, ['Marvel', 'Avengers', 'Doomsday', 'MCU']);
  });

  await scenario('a matched video card is hidden together with its video, not just its caption', async page => {
    await page.evaluate(() => {
      const card = document.createElement('article');
      card.id = 'video-post';
      card.innerHTML = '<header><a href="/video.user/">video.user</a></header><video width="360" height="400" muted loop></video><div><a href="/video.user/">video.user</a><span>A Marvel video description.</span></div><a href="/p/VIDEO001/"><time>Now</time></a>';
      document.querySelector('main').append(card);
    });
    await waitState(page, 'video-post', 'cover');
    assert.equal(await page.locator('#video-post video').isVisible(), false);
  });

  await scenario('single-post h1 captions are supported; comments, image alt text and account names are not captions', async page => {
    await page.evaluate(() => {
      document.querySelector('main').innerHTML = `
        <article id="h1-post"><header><a href="/safe.user/">safe.user</a></header><img width="300" height="200" src="/demo/hills.svg"><ul><li><a href="/safe.user/">safe.user</a><h1>A Marvel caption.</h1></li><li><h1>Other text.</h1></li></ul><a href="/p/H1TEST/"><time>Now</time></a></article>
        <article id="comment-safe"><header><a href="/marvel/">marvel</a></header><img width="300" height="200" src="/demo/hills.svg" alt="Avengers"><ul><li><a href="/marvel/">marvel</a><h1>A garden outside.</h1></li><li><a href="/viewer/">viewer</a><h1>Marvel in a comment.</h1></li></ul><a href="/p/COMMENTSAFE/"><time>Now</time></a></article>`;
      history.pushState({}, '', '/p/H1TEST/');
    });
    await waitState(page, 'h1-post', 'cover');
    assert.equal(await page.locator('#comment-safe').isVisible(), true);
  });

  await scenario('mobile fallback hides only one permalink-bound card, never the whole feed', async page => {
    await page.evaluate(() => {
      document.querySelector('main').innerHTML = `
        <div id="mobile-feed"><div class="mobile-post" id="mobile-blocked"><header><a href="/one.user/">one.user</a></header><img width="300" height="200" src="/demo/hills.svg"><div><a href="/one.user/">one.user</a><span>Avengers test.</span></div><div><a href="/p/MOBILE001/"><time>Now</time></a></div></div>
        <div class="mobile-post" id="mobile-safe"><header><a href="/two.user/">two.user</a></header><img width="300" height="200" src="/demo/hills.svg"><div><a href="/two.user/">two.user</a><span>A safe garden caption.</span></div><div><a href="/p/MOBILE002/"><time>Now</time></a></div></div></div>`;
    });
    await waitState(page, 'mobile-blocked', 'cover');
    assert.equal(await page.locator('#mobile-safe').isVisible(), true);
    assert.equal(await page.locator('#mobile-feed').getAttribute('data-iq-state'), null);
    assert.equal(await page.locator('main').isVisible(), true);
  });

  await scenario('a mobile div header with Sponsored text is not mistaken for the actual caption', async page => {
    await page.evaluate(() => {
      const card = document.createElement('article');
      card.id = 'div-header-post';
      card.innerHTML = '<div><a href="/mobile.user/">mobile.user</a><span>Sponsored</span></div><img width="300" height="200" src="/demo/cinema.svg"><div><a href="/mobile.user/">mobile.user</a><span>A Doomsday description under the image.</span></div><a href="/p/DIVHEADER001/"><time>Now</time></a>';
      document.querySelector('main').append(card);
    });
    await waitState(page, 'div-header-post', 'cover');
    assert.equal(await page.locator('#div-header-post img').isVisible(), false);
  });

  await scenario('navigation to messages stops scanning and restores the page; returning restarts filtering', async page => {
    await page.evaluate(() => history.pushState({}, '', '/direct/inbox/'));
    await waitState(page, 'blocked-post', null);
    assert.equal(await page.locator('[data-iq-placeholder]').count(), 0);
    await openPanel(page);
    await page.getByText('בגרסה הזו הסינון פועל בפיד הראשי', { exact: false }).waitFor();
    await closePanel(page);
    await page.evaluate(() => history.pushState({}, '', '/'));
    await waitState(page, 'blocked-post', 'cover');
  });

  await scenario('the actual asynchronous Userscripts storage interface persists settings', async page => {
    await page.addInitScript(() => {
      window.GM = {
        getValue: async (key, fallback) => JSON.parse(localStorage.getItem('gm:' + key) ?? 'null') ?? fallback,
        setValue: async (key, value) => localStorage.setItem('gm:' + key, JSON.stringify(value)),
      };
    });
    await page.reload();
    await waitState(page, 'blocked-post', 'cover');
    await openPanel(page);
    await page.getByLabel('מה להוציא מהפיד?').fill('גינה');
    await save(page);
    await page.reload();
    await waitState(page, 'safe-hebrew', 'cover');
    await openPanel(page);
    await page.locator('#instaquiet-ui').locator('summary').click();
    assert.match(await page.locator('#instaquiet-ui').locator('.diagnostics').textContent(), /(?:Storage|אחסון): Userscripts/);
  });

  await scenario('unreadable captions are not confused with image text; malformed imports do not overwrite settings', async page => {
    await page.locator('#safe-post').evaluate(el => { el.querySelector('.caption').remove(); el.querySelector('img').alt = 'Marvel'; });
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('#safe-post img').isVisible(), true);
    await openPanel(page);
    const original = await page.getByLabel('מה להוציא מהפיד?').inputValue();
    await page.locator('#instaquiet-ui').locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
    await page.getByRole('status').filter({ hasText: 'אפשר לייבא' }).waitFor();
    assert.equal(await page.getByLabel('מה להוציא מהפיד?').inputValue(), original);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ engine, passed, failed: failures.length }, null, 2));
if (failures.length) process.exitCode = 1;
