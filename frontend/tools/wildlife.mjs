import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 860 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const live = process.env.TEST_URL;
  await p.goto(new URL('?world=tiger', live || 'http://127.0.0.1:4178/').href);
  await p.waitForSelector('#studio canvas');
  const press = (name) => p.getByRole('button', { name, exact: true }).click();
  for (const [id, title] of Object.entries({
    tiger: 'Bengal tiger',
    lion: 'African lion',
    squid: 'Vampire squid',
    angler: 'Black seadevil',
    comb: 'Bloody-belly comb jelly',
  })) {
    if (id !== 'tiger') await press(title);
    await p.locator('#studio h2').getByText(title, { exact: true }).waitFor();
    await p.waitForFunction((w) => new URL(location.href).searchParams.get('world') === w, id);
    await p.waitForTimeout(live ? 570 : 2400);
    if (!live) await p.screenshot({ path: 'media/' + id + '.jpg', quality: 93 });
    console.log(id);
    if (id === 'lion') {
      await press('Close-up');
      await p.waitForTimeout(930);
      if (!live) await p.screenshot({ path: 'tmp/portrait.jpg' });
      await press('Full view');
    }
  }
  await press('▷ Director mode');
  await press('Exit director');
  await p.setViewportSize({ width: 390, height: 844 });
  await press('Bengal tiger');
  await p.waitForTimeout(1300);
  if (!live) await p.screenshot({ path: 'tmp/phone.jpg' });
  await press('← Atlas');
  assert(!p.url().includes('world='));
  assert.deepEqual(errors, []);
  console.log('Wildlife OK');
} finally {
  await browser.close();
}
