let tick,
  telemetry,
  prev = 0;
self.onmessage = async ({ data: d }) => {
  try {
    if (d.bytes) {
      const module = await WebAssembly.compile(d.bytes);
      if (WebAssembly.Module.imports(module).length)
        throw Error('Use a self-contained module without imports.');
      const instance = await WebAssembly.instantiate(module, {});
      instance.exports.init?.();
      telemetry = instance.exports.getTelemetry;
      prev = d.t;
      tick = instance.exports.tick;
      if (typeof tick !== 'function') throw Error('Missing tick export.');
    }
    const v = telemetry ? (tick(d.t - prev, d.oxygen), telemetry()) : tick(d.t, d.temp, d.oxygen);
    prev = d.t;
    if (!Number.isFinite(v)) throw Error('Expected a finite numeric result.');
    postMessage({ v: Math.max(0.25, Math.min(2, v)) });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
