import assert from 'node:assert/strict';
const base = process.env.API || 'http://localhost:8080';
const read = async (path, init) => {
  const r = await fetch(base + path, init);
  assert.ok(r.ok);
  return r.json();
};
const deep = await read('/api/specimens?query=' + encodeURIComponent('bioluminescent AND depth > 2000m'));
assert.equal(deep[0].id, 'jelly');
assert.ok((await read('/api/specimens/sequoia/timeline'))['-500']);
const challenge = await read('/api/challenges', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id: 'shark', mode: 'food' }),
});
assert.equal(challenge.url, '?challenge=food&key=51');
const client = new WebSocket(base.replace('http', 'ws') + '/ws/telemetry/whale');
const packet = await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(Error('Telemetry timed out')), 5000);
  client.onmessage = (e) => {
    clearTimeout(t);
    resolve(JSON.parse(e.data));
    client.close();
  };
});
assert.ok(packet.simulated && packet.id === 'whale' && packet.pressureKPa >= 101);
console.log('REST, filtering, history, challenge creation and WebSocket checks passed');
