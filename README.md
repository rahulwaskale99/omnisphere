<p align="center"><a href="https://github.com/rahulwaskale99"><img src="https://raw.githubusercontent.com/rahulwaskale99/rahulwaskale99/main/gallery/signature.svg" width="145" alt="waskel_ji"></a><br><sub>omnisphere &nbsp; · &nbsp; <a href="https://rahulwaskale99.github.io/stressframe/?guide=omnisphere">Quick start &amp; optional AI help</a></sub></p>

# OmniSphere

**Orbit Earth. Dive into the Atlantic. Follow a whale's heartbeat.**

[Launch the living atlas](https://rahulwaskale99.github.io/omnisphere/) · [Crown jelly](https://rahulwaskale99.github.io/omnisphere/?world=jelly) · [Human cells](https://rahulwaskale99.github.io/omnisphere/?world=cells) · [Whale anatomy](https://rahulwaskale99.github.io/omnisphere/?view=lab&species=whale&layer=3) · [Animated flight](media/flight.gif)

## About

An interactive WebGL nature atlas and experimental 3D lab by [**waskel_ji**](https://github.com/rahulwaskale99). Open the atlas on a phone or computer. Drag the globe, choose a pin and scroll into the habitat.

[![The OmniSphere atlas showing Earth from orbit, habitat pins and five species](media/orbit.jpg)](https://rahulwaskale99.github.io/omnisphere/)

## Animal encyclopedia

[Open the book](https://rahulwaskale99.github.io/omnisphere/?book=tiger) | [Red panda](https://rahulwaskale99.github.io/omnisphere/?book=panda) | [Axolotl](https://rahulwaskale99.github.io/omnisphere/?book=axolotl) | [Archaeopteryx](https://rahulwaskale99.github.io/omnisphere/?book=archaeopteryx)

[![Bengal tiger page with a searchable index, photograph, habitat, diet and field note](media/book.jpg)](https://rahulwaskale99.github.io/omnisphere/?book=tiger)

Browse 20 living animals and 12 dinosaurs. Search by name, habitat or food, choose a chapter, and save pages on this device. Each entry explains what the animal is. Look for expandable vocabulary on living animal pages and museum labels on fossils. Pages with 3D studies link directly to the scene.

The illustrated book works offline after the first complete cache. [Mobile preview](media/book-phone.jpg) and [image credits](https://rahulwaskale99.github.io/omnisphere/credits.html#plates). Run `node frontend/tools/book.mjs` against the preview to check navigation and offline access.

## From orbit to the fossil hall

[Watch an asteroid strike Earth](https://rahulwaskale99.github.io/omnisphere/?world=impact) · [Browse wildlife by country](https://rahulwaskale99.github.io/omnisphere/?country=IN) · [Visit the fossil hall](https://rahulwaskale99.github.io/omnisphere/?fossil=archaeopteryx)

[![The shock front moving across Earth](media/impact.jpg)](https://rahulwaskale99.github.io/omnisphere/?world=impact)

**Impact** runs for 15 seconds. Drag the time slider to inspect the approach, flash, expanding wave and returning debris. Time and sizes are compressed for storytelling. This is a visual effect, unsuitable for predicting the consequences of a real impact.

| Wildlife atlas | Fossil hall |
| --- | --- |
| ![Wildlife observations and photo credits](media/countries.jpg) | ![Tyrannosaurus display at the Carnegie Museum](media/fossils.jpg) |

- Choose a country or territory and an animal group. Open a name to see links to the species and observation. Live records come from [GBIF](https://techdocs.gbif.org/en/openapi/v1/occurrence). Only selected openly licensed photos appear. A local sample of 1,840 records across 250 regions works offline. These are recorded occurrences and coverage varies.
- Compare 12 dinosaur exhibits, including [the Berlin Archaeopteryx fossil](https://rahulwaskale99.github.io/omnisphere/?fossil=archaeopteryx), skull casts and mounted skeletons. Zoom in or go fullscreen. See [photo and source credits](https://rahulwaskale99.github.io/omnisphere/credits.html).
- In fullscreen the controls fade after 2.6 seconds of inactivity. Tap, move the pointer or use a key to bring them back. Reading panels and classroom challenges remain open. A focus view is available when the browser blocks fullscreen.

Run `node frontend/tools/impact.mjs` and `node frontend/tools/collections.mjs` against the local preview to check playback, controls, photos and offline data.

## Origins and the New Seven Wonders

Choose **Worlds → Origins** or **Worlds → 7 Wonders**. Press **Replay** for five illustrated stages or drag the stage slider. **X-ray** returns to the finished model and reveals its interior.

The 24 guides include short explanations, further reading and a question each. Correct answers are saved locally in this browser when storage is available. For the five original animals, choose the book icon on the atlas. In Worlds, open the guide below the title.

| [Birth of Earth](https://rahulwaskale99.github.io/omnisphere/?world=earth) | [Inside Earth](https://rahulwaskale99.github.io/omnisphere/?world=earth) | [Asteroids](https://rahulwaskale99.github.io/omnisphere/?world=asteroids) |
| --- | --- | --- |
| ![Birth of Earth](media/formation.jpg) | ![Inside Earth](media/core.jpg) | ![Asteroids](media/asteroids.jpg) |

| [Taj Mahal](https://rahulwaskale99.github.io/omnisphere/?world=taj) | [Inner dome](https://rahulwaskale99.github.io/omnisphere/?world=taj) |
| --- | --- |
| ![Taj Mahal](media/taj.jpg) | ![Inner dome](media/taj-inside.jpg) |

| [Colosseum](https://rahulwaskale99.github.io/omnisphere/?world=colosseum) | [Underground corridors](https://rahulwaskale99.github.io/omnisphere/?world=colosseum) |
| --- | --- |
| ![Colosseum](media/colosseum.jpg) | ![Underground corridors](media/colosseum-inside.jpg) |

| [Great Wall](https://rahulwaskale99.github.io/omnisphere/?world=wall) | [Petra](https://rahulwaskale99.github.io/omnisphere/?world=petra) |
| --- | --- |
| ![Great Wall](media/wall.jpg) | ![Petra](media/petra.jpg) |

| [Machu Picchu](https://rahulwaskale99.github.io/omnisphere/?world=machu) | [Chichén Itzá](https://rahulwaskale99.github.io/omnisphere/?world=chichen) |
| --- | --- |
| ![Machu Picchu](media/machu.jpg) | ![Chichén Itzá](media/chichen.jpg) |

| [Christ the Redeemer](https://rahulwaskale99.github.io/omnisphere/?world=rio) | [Field guide](https://rahulwaskale99.github.io/omnisphere/?world=tiger) |
| --- | --- |
| ![Christ the Redeemer](media/rio.jpg) | ![Field guide](media/guide.jpg) |

Construction stages explain structural principles. Exact work sequences, relative dimensions, colors and hidden structures are illustrative. Early Earth uses artistic surface textures. The asteroid study shows one possible rubble pile. Sources are linked in each guide.

## Five new wildlife encounters

[![Bengal tiger in bamboo at golden hour](media/tiger.jpg)](https://rahulwaskale99.github.io/omnisphere/?world=tiger)

| [African lion](https://rahulwaskale99.github.io/omnisphere/?world=lion) | [Black seadevil](https://rahulwaskale99.github.io/omnisphere/?world=angler) |
| --- | --- |
| ![Lion in the savanna](media/lion.jpg) | ![Anglerfish with a moving lure](media/angler.jpg) |
| [Vampire squid](https://rahulwaskale99.github.io/omnisphere/?world=squid) | [Bloody-belly comb jelly](https://rahulwaskale99.github.io/omnisphere/?world=comb) |
| ![Webbed arms and trailing filaments](media/squid.jpg) | ![Iridescent bands](media/comb.jpg) |

Open **Worlds**, swipe the species strip or search for **big cat** or **alien** with Ctrl/Cmd + K. Drag to orbit, pinch to zoom and tap **Close-up** to study the details. Switch to **Director mode** for an automatic camera pass. Copy the URL to share the selected animal.

These are procedural 3D studies. The big cats use animated gait cycles with a moving grass layer. The deep-sea studies use deforming membranes, a moving point light and a shader for the comb rows. Bio Lab anatomy and classroom controls remain specific to the original five atlas animals. [Natural history references](credits.html).

## More to explore

| [Midnight jellyfish](https://rahulwaskale99.github.io/omnisphere/?world=jelly) | [A person drawn with red blood cells](https://rahulwaskale99.github.io/omnisphere/?world=cells) |
| --- | --- |
| ![Luminescent jellyfish](media/jelly.jpg) | ![Cellular portrait](media/cells.jpg) |
| [Blue whale](https://rahulwaskale99.github.io/omnisphere/?view=lab&species=whale) | [Heart and circulation](https://rahulwaskale99.github.io/omnisphere/?view=lab&species=whale&layer=3) |
| ![Swimming whale](media/whale.jpg) | ![Transparent anatomy with pulse marker](media/heart.jpg) |
| [Great white shark](https://rahulwaskale99.github.io/omnisphere/?view=lab&species=shark) | [Scale arena](https://rahulwaskale99.github.io/omnisphere/?view=lab&species=whale&ref=1) |
| ![Shark](media/shark.jpg) | ![A whale and school bus](media/scale.jpg) |

<details><summary>Watch the flight from orbit to anatomy</summary>

![Animated recording of the atlas and Bio Lab](media/flight.gif)

</details>

[See all captures](media) · [Giant sequoia](https://rahulwaskale99.github.io/omnisphere/?world=sequoia) · [Try a mystery](https://rahulwaskale99.github.io/omnisphere/?challenge=identity&key=51)

## Explore

- In **Bio Lab**, drag to orbit. Press 1 through 5 to move between the surface, muscle, support structures, organs and nerves. Tap a label to inspect it. Space pauses motion.
- Change temperature, gravity, depth and oxygen in **Environment**. Compare a model with a diver, bus, T. rex or sequoia. At true scale, microscopic subjects can fall below a pixel.
- **Senses** illustrates calls, electric fields, magnification, ultraviolet guides or contact. **Field card** exports PNG, WebM on supported browsers and an interactive link. The URL contains your scenario settings.
- Open **Worlds** for the animated jellyfish, cellular portrait, tree chronology and dinosaur study. Try Director mode with sound. Use the three-dot menu from Bio Lab for a tracking shot of the active animal. Worlds can load a local self-contained GLB including Draco-compressed meshes.
- **Classroom** creates identification and food-link challenges for the five Bio Lab animals. Answers stay on the device. These are self-checks, not secured exams.
- Press Ctrl / Cmd + K. Try `size < 2cm`, `compare: whale vs falcon speed`, `bioluminescent AND depth > 2000m` and `era: cretaceous`.

## Running locally

The repository root contains the built static app for GitHub Pages. The browser uses WebGL 2. After the Offline ready indicator appears on the hosted build, reload without a connection to revisit the built-in scenes.

```sh
git clone https://github.com/rahulwaskale99/omnisphere.git
cd omnisphere
docker compose up --build
```

Open [localhost:4178](http://localhost:4178). The Java service listens on port 8080. To rebuild or run individual pieces without Docker, use Node.js 22+, Java 21 and Maven 3.9+.

```sh
cd frontend
npm ci
npm run build
npm test
npx tsc -p .
npm start
```

In another terminal from the repo root, run `mvn -f backend/pom.xml spring-boot:run`. With both services running, execute `node frontend/tools/backend.mjs`, `node frontend/tools/smoke.mjs`, `node frontend/tools/worlds.mjs` and `node frontend/tools/wildlife.mjs`. Browser checks use Chrome. Run `node frontend/tools/guide.mjs` and `node frontend/tools/chapters.mjs` for the guides and new scenes. The Worlds check writes screenshots to media when run locally.

## Bio-API

The public site runs a local model. Try this in the browser console.

```js
console.table(OmniSphere.snapshot().species)
const stop = OmniSphere.subscribe(frame => console.log(frame.selected, frame.seconds))
stop()
```

The browser can also consume the Java feed with `const disconnect = OmniSphere.connect("ws://localhost:8080/ws/telemetry/whale", console.log)` when running locally. Call `disconnect()` to close it.

The optional Node dev server relays local browser frames at `ws://127.0.0.1:4178/live` when enabled in Dev tools. The Spring service generates independent synthetic samples every 250 ms. GitHub Pages hosts static assets only.

```sh
curl 'http://localhost:8080/api/specimens?query=ocean'
curl 'http://localhost:8080/api/specimens/sequoia/timeline'
curl -H 'Content-Type: application/json' -d '{"id":"shark","mode":"food"}' http://localhost:8080/api/challenges
```

Connect a WebSocket client to `ws://localhost:8080/ws/telemetry/whale`. Replace whale with shark, falcon, bee, bear, rex, jelly or sequoia. [Build a Rust simulation cartridge](wasm-sdk/README.md) or choose **Rust boids** in Dev tools.

## Model scope and credits

The atlas uses original procedural meshes and shader motion. The Worlds renderer uses React Three Fiber, HDR lighting, depth of field, fog and threshold bloom. The camera, lighting and models are artistic studies. Anatomy, blood cells, habitat pins, sensory effects, energy usage, survival indicators and growth rings are illustrative. They are unsuitable for clinical, animal-care or ecological predictions. Daylight defaults to cinematic lighting. The sun control switches to an approximate current UTC solar angle.

[Data sources and image attributions](https://rahulwaskale99.github.io/omnisphere/credits.html) · [Source credits](credits.html) · [Library notices](assets/licenses.txt)
