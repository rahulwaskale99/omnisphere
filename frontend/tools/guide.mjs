import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 820 } });
  const live = process.env.TEST_URL;
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const url = new URL('?world=tiger', live || 'http://127.0.0.1:4178/');
  await page.goto(url.href);
  const click = (s) => page.locator(s).click({ timeout: 18000 });
  await click('.guideOpen');
  await page.waitForTimeout(680);
  if (!live) await page.screenshot({ path: 'media/guide.jpg', quality: 92 });
  await page.getByRole('button', { name: 'Scent', exact: true }).click();
  assert.match(await page.locator('.fieldTest [role=status]').innerText(), /Try again/);
  await page.getByRole('button', { name: 'Body outline', exact: true }).click();
  await page.keyboard.press('Escape');
  await click('#studio .cinHead > button');
  await page.reload();
  await click('#info');
  assert.match(await page.locator('.fieldTest small').innerText(), /1 \/ 24/);
  await click('#close');
  await page.setViewportSize({ width: 375, height: 740 });
  for (const id of [
    'tiger',
    'lion',
    'squid',
    'angler',
    'comb',
    'jelly',
    'rex',
    'cells',
    'sequoia',
    'whale',
    'shark',
    'bee',
    'bear',
    'falcon',
    'earth',
    'impact',
    'asteroids',
    'wall',
    'chichen',
    'rio',
    'petra',
    'colosseum',
    'machu',
    'taj',
  ]) {
    await page.evaluate((id) => window.openFieldGuide(id), id);
    assert(
      await page
        .locator('.fieldGuide')
        .evaluate(
          (g) => g.scrollWidth <= g.clientWidth + 1 && g.querySelector('a').href.startsWith('https://'),
        ),
      id,
    );
    if (id === 'squid' && !live) {
      await page.waitForTimeout(420);
      await page.screenshot({ path: 'tmp/guide-phone.jpg' });
    }
    for (let i = 0; i < 3; i++) {
      await page.locator('.fieldChoices button').nth(i).click();
      if (await page.locator('.right').count()) break;
    }
    assert.equal(await page.locator('.fieldChoices .right').count(), 1);
    if (id === 'taj') assert.match(await page.locator('.fieldTest small').innerText(), /24 \/ 24/);
    await click('#close');
  }
  assert.deepEqual(errors, []);
  console.log('24 guides, quiz retries, persisted score and phone widths passed');
} finally {
  await browser.close();
}
