import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const movie = process.argv.includes('--movie');
const url = process.env.TEST_URL || 'http://127.0.0.1:4178/';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  const p = await browser.newPage({
    viewport: movie ? { width: 1120, height: 700 } : { width: 1440, height: 900 },
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 700));
      errors.push(m.text());
    }
  });
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  const start = new Date('2026-05-01T11:00:00Z');
  await p.clock.install({ time: start });
  await p.clock.pauseAt(new Date(+start + 1200));
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
  const go = async (n) => {
    for (let j = 0; j < n; j++) await p.clock.fastForward(87);
  };
  const click = (selector) => p.evaluate((s) => document.querySelector(s).click(), selector);
  const snap = async (name) => {
    await p.waitForTimeout(460);
    await p.screenshot({ path: 'media/' + name + '.jpg', quality: 93 });
    console.log(name);
  };
  const show = async (id, layer = 0) => {
    await p.goto(url + '?view=lab&species=' + id + '&layer=' + layer);
    await p.evaluate(() => document.fonts.ready);
    await go(8);
  };
  await go(6);
  if (errors.length) throw Error('Bad rendering');
  if (!movie) {
    await snap('orbit');
    await show('whale');
    await snap('whale');
    await show('whale', 3);
    await snap('heart');
    await show('shark');
    await snap('shark');
    await show('whale', 2);
    await snap('skeleton');
    await show('whale');
    await click('#compare');
    await click('#ref1');
    await click('#shut');
    await go(3);
    await snap('scale');
    await show('falcon');
    await snap('falcon');
    await show('bee');
    await snap('bee');
    await show('bear');
    await snap('tardigrade');
    await p.setViewportSize({ width: 390, height: 844 });
    await show('shark');
    await snap('mobile');
  } else {
    mkdirSync('tmp/frames', { recursive: true });
    for (let j = 0; j < 110; j++) {
      if (j === 12)
        await p.evaluate(() =>
          document
            .getElementById('viewport')
            .dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true })),
        );
      if (j === 50) await click('[data-layer="2"]');
      if (j === 67) await click('[data-layer="3"]');
      if (j === 87) {
        await click('[data-layer="0"]');
        await click('#compare');
        await click('#ref1');
        await click('#shut');
      }
      await go(1);
      await p.screenshot({ path: 'tmp/frames/' + String(j).padStart(3, '0') + '.jpg', quality: 91 });
      if (j % 15 === 0) console.log('frame', j);
    }
  }
  if (errors.length) throw Error('Rendering errors');
} finally {
  await browser.close();
}
