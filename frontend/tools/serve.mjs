import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const port = Number(process.env.PORT || 4178);
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.gif': 'image/gif',
};
const server = createServer(async (req, res) => {
  try {
    let path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!/^(assets\/(draco\/)?|modules\/|media\/)?[a-z0-9_-]+\.[a-z0-9]+$/i.test(path)) throw Error();
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'text/plain', 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Unknown route');
  }
});
const hub = new WebSocketServer({
  server,
  path: '/live',
  maxPayload: 8192,
  verifyClient: ({ origin }) =>
    !origin || ['http://localhost:' + port, 'http://127.0.0.1:' + port].includes(origin),
});
hub.on('connection', (client) =>
  client.on('message', (message) => {
    try {
      const frame = JSON.parse(message);
      if (frame.type !== 'omnisphere.v1' || !Array.isArray(frame.species)) return;
      for (const subscriber of hub.clients)
        if (subscriber !== client && subscriber.readyState === 1 && subscriber.bufferedAmount < 32768)
          subscriber.send(JSON.stringify(frame));
    } catch {}
  }),
);
server.listen(port, '127.0.0.1', () => console.log('OmniSphere at http://127.0.0.1:' + port));
