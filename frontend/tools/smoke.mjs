import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import WebSocket from 'ws';
const url = process.env.TEST_URL || 'http://127.0.0.1:4178/';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
let listener;
try {
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 776 },
    deviceScaleFactor: 0.65,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(16000);
  const errors = [];
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 450));
      errors.push(m.text().slice(0, 100));
    }
  });
  const el = (s) => p.locator(s);
  const press = async (id) => el('#' + id).click();
  const text = (id) => el('#' + id).textContent();
  const ready = () => p.waitForFunction(() => !!window.OmniSphere);
  const frame = () => p.evaluate(() => window.OmniSphere.snapshot());
  const input = (id, value) =>
    el('#' + id).evaluate((node, n) => {
      node.value = n;
      node.dispatchEvent(new Event('input'));
    }, value);
  const dl = async (id) => {
    const wait = p.waitForEvent('download', { timeout: 26000 });
    await press(id);
    const result = await wait;
    const file = await result.path();
    console.log(result.suggestedFilename(), fs.statSync(file).size);
    assert.ok(fs.statSync(file).size > 512);
  };
  const res = await p.goto(url);
  assert.equal(res.status(), 200);
  await ready();
  assert.equal(await text('name'), 'Blue Whale');
  assert.equal((await frame()).species.length, 5);
  await el('#viewport').hover();
  await p.mouse.wheel(0, 140);
  await el('body.inside:not(.flying)').waitFor();
  await press('env');
  await input('gravity', 1.8);
  await input('temperature', 34);
  await input('depth', 195);
  await input('oxygen', 63);
  assert.ok((await frame()).species[0].condition < 30);
  await press('defaultEnv');
  await press('shut');
  for (let j = 1; j <= 4; j++) await el('[data-layer="' + j + '"]').click();
  await p.waitForFunction(() => OmniSphere.snapshot().layer === 'Nerves');
  await el('[data-layer="0"]').click();
  await press('compare');
  await press('ref1');
  assert.match(await text('ratio'), /2.36/);
  await press('ref2');
  await press('leaveArena');
  await press('sense');
  assert.match(await text('hint'), /Acoustic/);
  await press('sense');
  await press('play');
  const frozen = (await frame()).seconds;
  await p.waitForTimeout(480);
  assert.equal((await frame()).seconds, frozen);
  await press('play');
  console.log('Orbit, dive, environment, x-ray, scale, senses and pause passed');
  await press('share');
  const share = await el('#url').inputValue();
  await dl('saveImg');
  if (await el('#video').count()) await dl('video');
  await press('close');
  await press('back');
  await el('body:not(.inside):not(.flying)').waitFor();
  await p.keyboard.press('Control+k');
  await el('#query').fill('show: ocean AND depth > 200m');
  assert.equal(await el('#searchPanel button').count(), 6);
  assert.match(await text('searchPanel'),/Black seadevil/);
  assert.match(await text('searchPanel'), /Crown jelly/);
  await el('#query').fill('bioluminescent AND depth > 2000m');
  assert.equal(await el('#searchPanel button').count(), 1);
  assert.match(await text('searchPanel'), /Crown jelly/);
  await el('#query').fill('era: cretaceous');
  assert.match(await text('searchPanel'), /T. rex/);
  await el('#query').fill('size < 2cm');
  assert.equal(await el('#searchPanel button').count(), 2);
  await el('#query').fill('compare: whale vs falcon speed');
  assert.equal(await el('#searchPanel button').count(), 2);
  await el('[data-key="falcon"]').click();
  assert.equal(await text('name'), 'Peregrine Falcon');
  await press('classroom');
  await el('#classSpecies').selectOption('shark');
  await el('#lesson').selectOption('food');
  await press('generate');
  const assignment = await el('#assignment').inputValue();
  await p.goto(assignment);
  await ready();
  await el('#challengebar button').filter({ hasText: 'Seals' }).click();
  await press('finish');
  assert.equal((await frame()).selected, 'shark');
  console.log('Export, atlas filters and classroom link passed');
  await press('dev');
  await press('example');
  await p.waitForFunction(() => document.getElementById('moduleText').textContent.includes('Surge'));
  if (await el('#socket').count()) {
    listener = new WebSocket(url.replace('http:', 'ws:') + 'live');
    await new Promise((resolve, reject) => {
      listener.once('open', resolve);
      listener.once('error', reject);
    });
    const message = new Promise((resolve) => listener.once('message', resolve));
    await press('socket');
    const data = await Promise.race([
      message,
      new Promise((_, rej) => setTimeout(() => rej(Error('No socket frame')), 5500)),
    ]);
    assert.equal(JSON.parse(data).species.length, 5);
    listener.close();
  }
  await press('boids'); await p.waitForFunction(()=>document.getElementById('moduleText').textContent.includes('Rust boids'));
  await dl('saveData');
  await press('unload');
  await el('#plugin').setInputFiles({
    name: 'invalid.wasm',
    mimeType: 'application/wasm',
    buffer: Buffer.from('not a module'),
  });
  await p.waitForFunction(() => document.getElementById('moduleText').textContent.includes('stopped'));
  await press('close');
  console.log('WASM and telemetry passed');
  await p.goto(share);
  await ready();
  assert.equal((await frame()).selected, 'whale');
  for (const id of ['shark', 'falcon', 'bee', 'bear', 'whale']) {
    await press('switch');
    await el('[data-key="' + id + '"]').click();
    await press('sense');
    await press('sense');
    assert.equal((await frame()).selected, id);
  }
  for (const [width, height] of [
    [390, 844],
    [320, 680],
    [768, 1024],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    const sizes = await p.evaluate(() =>
      ['anatomy', 'toolbar', 'back', 'meters'].map((id) => {
        const r = document.getElementById(id).getBoundingClientRect();
        return r.left >= -1 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      }),
    );
    assert.ok(sizes.every(Boolean), width + 'px ' + sizes);
  }
  if (process.env.TEST_URL) {
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await ctx.setOffline(true);
    await p.goto(url + '?view=lab&species=bee');
    await ready();
    assert.equal((await frame()).selected, 'bee');
    await ctx.setOffline(false);
    console.log('Offline navigation passed');
  }
  assert.deepEqual(errors, []);
  console.log('Species switching, linked scenes, mobile and desktop passed');
} finally {
  listener?.close();
  await browser.close();
}
