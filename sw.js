const VERSION="omnisphere-11380823255e", FILES=["./","worlds.js","modules/boids.wasm","assets/draco/draco_decoder.wasm","assets/draco/draco_wasm_wrapper.js","index.html","app.js","style.css","logo.svg","credits.html","modules/surge.wasm","modules/worker.js","assets/bear.png","assets/bee.jpg","assets/clouds.jpg","assets/day.jpg","assets/falcon.jpg","assets/forest.hdr","assets/inter-latin-wght-normal.woff2","assets/jetbrains-mono-latin-wght-normal.woff2","assets/licenses.txt","assets/night.jpg","assets/shark.jpg","assets/space-grotesk-latin-wght-normal.woff2","assets/whale.jpg"];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('omnisphere-') && k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    caches
      .open(VERSION)
      .then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)),
  );
});
