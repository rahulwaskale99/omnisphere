import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await browser.newPage({ viewport: { width: 1320, height: 875 } });
  const live = process.env.TEST_URL;
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const click = (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 18000 });
  const photo = async (id) => {
    if (!live) {
      await p.waitForTimeout(490);
      await p.screenshot({ path: 'media/' + id + '.jpg', quality: 92 });
    }
  };
  await p.goto(new URL('?world=earth', live || 'http://127.0.0.1:4178/').href);
  await click('Replay');
  await p.waitForFunction(() => document.querySelector('.timeline input').value === '1');
  await click('Pause');
  await photo('formation');
  await click('X-ray');
  await photo('core');
  await click('Asteroids');
  await photo('asteroids');
  await click('X-ray');
  await click('7 Wonders');
  for (const [id, label] of Object.entries({
    taj: 'Taj Mahal',
    colosseum: 'Colosseum',
    wall: 'Great Wall',
    petra: 'Petra',
    machu: 'Machu Picchu',
    chichen: 'Chichén Itzá',
    rio: 'Christ the Redeemer',
  })) {
    await click(label);
    await p.waitForFunction((id) => location.search.includes('world=' + id), id);
    await photo(id);
    await p.locator('.timeline input').fill('2');
    await click('X-ray');
    assert.equal(await p.locator('.timeline input').inputValue(), '4');
    assert.match(await p.locator('.timeline p').innerText(), /Model/);
    if (id === 'taj' || id === 'colosseum') await photo(id + '-inside');
    await p.locator('.guideOpen').click();
    assert.equal(await p.locator('#title').innerText(), label);
    await p.locator('#close').click();
    console.log(label);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await click('Taj Mahal');
  if (!live) await p.screenshot({ path: 'tmp/taj-mobile.jpg' });
  await click('Nature');
  await p.waitForSelector('#studio .guideOpen');
  assert.deepEqual(errors, []);
  console.log('Origins and all seven construction guides passed');
} finally {
  await browser.close();
}
