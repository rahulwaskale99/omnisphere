const VERSION="omnisphere-91a0a9a14ad0", FILES=["./","worlds.js","modules/boids.wasm","assets/draco/draco_decoder.wasm","assets/draco/draco_wasm_wrapper.js","index.html","app.js","style.css","logo.svg","credits.html","modules/surge.wasm","modules/worker.js","assets/bear.png","assets/bee.jpg","assets/clouds.jpg","assets/day.jpg","assets/falcon.jpg","assets/forest.hdr","assets/fossil-allosaurus.jpg","assets/fossil-ankylosaurus.jpg","assets/fossil-archaeopteryx.jpg","assets/fossil-brachiosaurus.jpg","assets/fossil-diplodocus.jpg","assets/fossil-iguanodon.jpg","assets/fossil-parasaurolophus.jpg","assets/fossil-spinosaurus.jpg","assets/fossil-stegosaurus.jpg","assets/fossil-triceratops.jpg","assets/fossil-tyrannosaurus.jpg","assets/fossil-velociraptor.jpg","assets/inter-latin-wght-normal.woff2","assets/jetbrains-mono-latin-wght-normal.woff2","assets/licenses.txt","assets/night.jpg","assets/plate-angler.png","assets/plate-axolotl.jpg","assets/plate-comb.jpg","assets/plate-elephant.jpg","assets/plate-giraffe.jpg","assets/plate-jelly.jpg","assets/plate-koala.jpg","assets/plate-lion.jpg","assets/plate-octopus.jpg","assets/plate-otter.jpg","assets/plate-panda.jpg","assets/plate-penguin.jpg","assets/plate-squid.jpg","assets/plate-tiger.jpg","assets/plate-turtle.jpg","assets/shark.jpg","assets/space-grotesk-latin-wght-normal.woff2","assets/whale.jpg"];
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
