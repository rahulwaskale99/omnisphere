import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 930 } });
  const live = process.env.TEST_URL;
  const errors = [];
  p.on('pageerror', (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 160));
  });
  const shot = async (name) => {
    await p.waitForTimeout(650);
    if (!live) await p.screenshot({ path: 'media/' + name + '.jpg', quality: 93 });
  };
  await p.goto(live || 'http://127.0.0.1:4178/');
  await p.locator('#library').click();
  await p.locator('[data-c=country]').click();
  assert.equal(await p.locator('[aria-label="Country or territory"] option').count(), 250);
  await p.waitForSelector('.speciesRecords article');
  console.log(await p.locator('.dataStatus').innerText());
  await p.waitForTimeout(1550);
  await shot('countries');
  await p.locator('[aria-label="Country or territory"]').selectOption('BR');
  await p.waitForSelector('.speciesRecords article');
  await p.locator('.speciesRecords article button:not(.inspectPhoto)').first().click();
  await p.locator('[data-c="fossil"]').click();
  await p.locator('.viewBone img').evaluate((i) => i.decode());
  await shot('fossils');
  for (let i = 0; i < 12; i++) {
    await p.locator('[aria-label="Dinosaur"]').selectOption(String(i));
    await p.locator('.viewBone img').evaluate((i) => i.decode());
  }
  await p.locator('#viewBone').click();
  await p.waitForSelector('#specimenViewer.still', { timeout: 9000 });
  await p.mouse.move(150, 120);
  await p.locator('#specimenViewer button').click();
  await p.locator('#zoomBone').click();
  assert(await p.locator('.viewBone').evaluate((el) => el.scrollWidth > el.clientWidth));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('#zoomBone').click();
  if (!live) await p.screenshot({ path: 'tmp/fossil-phone.jpg' });
  await p.locator('#close').click();
  if (!live) await p.screenshot({ path: 'tmp/home-phone.jpg' });
  await p.context().setOffline(true);
  await p.locator('#library').click();
  await p.locator('[data-c=country]').click();
  await p.waitForSelector('.speciesRecords article');
  assert.match(await p.locator('.dataStatus').innerText(), /Saved sample/);
  await p.context().setOffline(false);
  await p.locator('[data-c="impact"]').click();
  await p.waitForSelector('[aria-label="Impact time"]');
  assert.deepEqual(errors, []);
  console.log('Countries, fossils, offline sample and impact shortcut passed');
} finally {
  await b.close();
}
