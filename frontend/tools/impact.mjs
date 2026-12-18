import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 1180, height: 790 } });
  const errors = [];
  p.on('pageerror', (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 400));
      errors.push(m.text());
    }
  });
  const live = process.env.TEST_URL;
  await p.goto(new URL('?world=impact', live || 'http://127.0.0.1:4178/').href);
  const time = p.locator('[aria-label="Impact time"]');
  await time.waitFor();
  await p.waitForTimeout(1150);
  for (const [t, name] of [
    ['3.5', 'approach'],
    ['5.8', 'impact'],
    ['7.4', 'wave'],
  ]) {
    await time.fill(t);
    await p.waitForTimeout(760);
    if (!live) await p.screenshot({ path: 'media/' + name + '.jpg', quality: 92 });
  }
  await p.locator('.cinemaFull').click();
  await p.waitForSelector('body.immersive', { timeout: 9000 });
  await p.waitForTimeout(550);
  assert(!(await p.locator('.cinBar').isVisible()));
  if (!live) await p.screenshot({ path: 'media/immersive.jpg', quality: 92 });
  await p.mouse.move(450, 230);
  await p.locator('.cinemaFull').click();
  await p.getByText('Restart', { exact: true }).click();
  await p.waitForFunction(() => Number(document.querySelector('.timeline input').value) < 3);
  assert.deepEqual(errors, []);
  console.log('Impact, scrub, fullscreen idle and wake up passed');
} finally {
  await b.close();
}
