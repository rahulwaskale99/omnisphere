import { test } from 'node:test';
import assert from 'node:assert/strict';
import { species, search, simulate, habitat } from '../src/data.js';
import fs from 'node:fs';
test('filters and unit conversions', () => {
  assert.equal(search('size < 2cm').length, 2);
  assert.equal(search('show: ocean AND depth > 300m')[0].id, 'shark');
  assert.equal(search('compare: whale vs falcon speed').length, 2);
});
test('no pulse assigned to a water bear', () =>
  assert.equal(simulate(species[4], habitat(species[4]), 0).bpm, null));
test('vitals stay bounded even under extreme sliders', () => {
  for (const s of species)
    for (const depth of [0, 600])
      for (const oxygen of [15, 130]) {
        const v = simulate(s, { ...habitat(s), depth, oxygen, gravity: 2 }, 1);
        assert.ok(v.condition >= 0 && v.condition <= 100 && Number.isFinite(v.speed));
      }
});
test('Rust cartridge reacts to oxygen level', async () => {
  const {
    instance: { exports: f },
  } = await WebAssembly.instantiate(fs.readFileSync(new URL('../../modules/boids.wasm', import.meta.url)));
  f.init();
  const initial = f.getTelemetry();
  for (let j = 0; j < 30; j++) f.tick(0.2, 40);
  assert.ok(f.getTelemetry() < initial);
});
