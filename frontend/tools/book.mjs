import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 960 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const live = process.env.TEST_URL;
  const url = new URL('?book=tiger', live || 'http://127.0.0.1:4178/');
  const click = (s) => p.locator(s).click({ timeout: 10000 });
  await p.goto(url.href);
  await p.waitForSelector('.bookPage h3');
  await p.waitForTimeout(850);
  if (!live) await p.screenshot({ path: 'media/book.jpg', quality: 93 });
  const ids = await p.locator('[data-entry]').evaluateAll((list) => list.map((b) => b.dataset.entry));
  assert.equal(ids.length, 32);
  for (const id of ids) {
    await click('[data-entry="' + id + '"]');
    await p.locator('.bookLead img').evaluate((img) => img.decode());
    assert((await p.locator('.bookLead p').innerText()).length > 65, id);
    assert.equal(new URL(p.url()).searchParams.get('book'), id);
  }
  await p.locator('#bookFind').fill('axolotl');
  await click('#bookmark');
  await p.reload();
  await p.locator('.bookIndex select').selectOption('Saved');
  assert.equal(await p.locator('[data-entry]').count(), 1);
  await p.setViewportSize({ width: 390, height: 840 });
  await p.locator('.bookIndex select').selectOption('');
  await p.locator('#bookFind').fill('panda');
  await p.locator('.bookLead img').evaluate((i) => i.decode());
  if (!live) await p.screenshot({ path: 'media/book-phone.jpg', quality: 92 });
  assert(await p.locator('.bookPage').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await p.locator('#bookFind').fill('tiger');
  await click('#openStudy');
  await click('.guideOpen');
  assert.match(await p.locator('.guideIntro').innerText(), /large wild cat/);
  await click('.fieldGuide>.secondary');
  await p.locator('#bookFind').fill('lion');
  await click('#openStudy');
  await p.waitForFunction(() => document.querySelector('#studio h2')?.textContent === 'African lion');
  await click('#studio .cinHead > button');
  if (!live) await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js')})
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:35000})
  await p.context().setOffline(true);
  await p.goto(url.href);
  await p.locator('.bookLead img').evaluate((i) => i.decode());
  await click('.bookPage summary');
  assert(await p.locator('.bookPage details p').isVisible());
  assert.deepEqual(errors, []);
  console.log('32 entries, images, search, saved pages, mobile, 3D and offline passed');
} finally {
  await browser.close();
}
