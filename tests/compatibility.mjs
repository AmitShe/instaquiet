import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { chromium, webkit } from 'playwright';
const current = await readFile(new URL('../dist/instaquiet.user.js', import.meta.url), 'utf8');
const artwork = (await readFile(new URL('../demo/cinema.svg', import.meta.url))).toString('base64');
const browser = process.env.INSTAQUIET_ENGINE === 'webkit' ? await webkit.launch({headless:true}) : await chromium.launch({channel:'chrome',headless:true});
try {
 for (const revision of ['0793c8f','aa836b0','96cd468']) {
 const old = execFileSync('git', ['show', `${revision}:dist/instaquiet.user.js`], {encoding:'utf8'});
 for (const order of ['old-first','new-first','old-delayed']) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  await page.route('https://www.instagram.com/**', route => route.fulfill({contentType:'text/html',body:('<!doctype html><html lang="en"><body style="margin:0;background:#0c1115"><main><article style="width:390px"><header style="height:70px;color:white"><a href="/example/">example</a></header><img width="390" height="500" src="data:image/svg+xml;base64,IMAGE_DATA"><div><a href="/example/">example</a><span>Marvel example caption</span></div><a href="/p/ABC/">Now</a></article></main></body></html>').replace('IMAGE_DATA', artwork)}));
  await page.goto('https://www.instagram.com/');
  await page.evaluate(() => { window.testSettings={enabled:true,mode:'blur',words:['Marvel'],language:'en'}; window.GM={getValue:async()=>window.testSettings,setValue:async(k,v)=>{window.testSettings=v}}; });
  if(order==='old-delayed') { await page.evaluate(() => { GM.getValue = () => new Promise(resolve => setTimeout(() => resolve(window.testSettings), 300)); }); await page.addScriptTag({content:old}); await page.evaluate(() => { GM.getValue = async () => window.testSettings; }); }
  if(order==='old-first') { await page.addScriptTag({content:old}); await page.waitForTimeout(100); }
  await page.addScriptTag({content:current});
  if(order==='new-first') { await page.addScriptTag({content:old}); }
  await page.addScriptTag({content:current});
  await page.waitForTimeout(1000);
  await page.locator('article img').evaluate(image => image.decode());
  assert.equal(await page.locator('[data-iq-placeholder]').count(),0,`${order}: no legacy notices above post`);
  assert.equal(await page.locator('[data-iq-blur-overlay]').count(),1,`${order}: one overlay`);
  const overlay=page.locator('[data-iq-blur-overlay]');
  const rect=await overlay.boundingBox(), card=await page.locator('article').boundingBox();
  assert.ok(Math.abs(rect.y+rect.height/2-card.y-card.height/2)<2,'overlay centered inside card');
  assert.equal(await overlay.evaluate(e=>getComputedStyle(e).filter),'none');
  assert.equal(await page.locator('article').evaluate(e=>getComputedStyle(e).filter),'none');
  await mkdir(new URL('../test-results/', import.meta.url), {recursive:true});
  if (order === 'old-first') await page.screenshot({path:new URL('../test-results/blur-fixed.png',import.meta.url).pathname});
  assert.match(await page.locator('article > img').evaluate(e=>getComputedStyle(e).filter), /blur/);
  await overlay.getByRole('button',{name:'Show anyway'}).click();
  assert.equal(await page.locator('[data-iq-state]').count(),0,'reveal restores post');
  assert.equal(await page.locator('[data-iq-placeholder]').count(),0,'legacy does not reblock revealed post');
  await page.locator('#instaquiet-ui').locator('.launcher').click();
  await page.getByLabel('How should a match appear?').selectOption('cover');
  await page.getByRole('button',{name:'Save settings',exact:true}).click();
  await page.getByRole('button',{name:'Close settings'}).click();
  assert.equal(await page.locator('[data-iq-placeholder]').count(),1,'one cover notice');
  assert.equal(await page.locator('[data-iq-blur-overlay]').count(),0);
  await page.locator('#instaquiet-ui').locator('.launcher').click();
  await page.getByLabel('How should a match appear?').selectOption('blur');
  await page.getByRole('button',{name:'Save settings',exact:true}).click();
  await page.getByRole('button',{name:'Close settings'}).click();
  assert.equal(await page.locator('[data-iq-placeholder]').count(),0);
  assert.equal(await page.locator('[data-iq-blur-overlay]').count(),1);
  console.log(`PASS ${revision} ${order}: one sharp centered notice; reveal works`);
  await page.close();
 }
 }
} finally { await browser.close(); }
