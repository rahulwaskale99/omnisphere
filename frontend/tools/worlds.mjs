import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 800 }, deviceScaleFactor: 1 });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message, e.stack?.slice(0, 300));
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.log(m.text().slice(0, 600));
    }
  });
  await p.goto(process.env.TEST_URL || 'http://127.0.0.1:4178/');
  await p.locator('#worlds').click({ timeout: 15000 });
  await p.waitForSelector('#studio canvas', { timeout: 18000 });
  for (const [name, label] of [
    ['jelly', 'Crown jelly'],
    ['cells', 'Human blood'],
    ['sequoia', 'Giant sequoia'],
    ['rex', 'T. rex'],
  ]) {
    if (name !== 'jelly') await p.getByRole('button', { name: label, exact: true }).click();
    await p.waitForTimeout(2500);
    if (!process.env.TEST_URL) await p.screenshot({ path: 'media/' + name + '.jpg', quality: 92 });
    console.log(name);
    if (name === 'sequoia') {
      await p.locator('[aria-label="Growth section"]').fill('88');
      await p.waitForTimeout(400);
    }
  }
  await p.getByText('▷ Director mode').click();
  await p.waitForTimeout(700);
  await p.getByText('← Atlas').click();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
