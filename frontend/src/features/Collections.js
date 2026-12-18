import { animalBook, profileFor } from './AnimalBook';
import { fossils } from './fossils';
import { snapshot } from './countries';
const regions = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = Object.keys(snapshot)
  .map((code) => [code, regions.of(code)])
  .sort((a, b) => a[1].localeCompare(b[1]));
const groups = { Mammals: 359, Birds: 212, Reptiles: 358, Amphibians: 131, Insects: 216, 'All animals': 0 };
const base = 'https://api.gbif.org/v1/occurrence/search?';
const link = (href, label) => {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  return a;
};
const photo = (id) => 'assets/fossil-' + id.toLowerCase() + '.jpg';
export function collections({ modal, panel, dialog, worlds }) {
  function inspect(src, name, byline) {
    const viewer = document.createElement('dialog');
    viewer.id = 'specimenViewer';
    viewer.setAttribute('aria-label', name);
    const img = new Image();
    img.onerror = () => {
      img.onerror = null;
      img.src = src.replace('/large.', '/medium.');
    };
    img.src = src;
    img.alt = name;
    const header = document.createElement('div');
    const close = document.createElement('button');
    close.textContent = 'Close';
    close.onclick = () => viewer.close();
    const heading = document.createElement('b');
    heading.textContent = name;
    header.append(heading, close);
    const caption = byline.cloneNode(true);
    viewer.append(img, header, caption);
    document.body.append(viewer);
    viewer.showModal();
    const native = !document.fullscreenElement;
    if (native) document.documentElement.requestFullscreen?.().catch(() => {});
    let timer;
    function wake() {
      viewer.classList.remove('still');
      clearTimeout(timer);
      timer = setTimeout(() => viewer.classList.add('still'), 2600);
    }
    for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) viewer.addEventListener(e, wake);
    wake();
    viewer.onclose = () => {
      clearTimeout(timer);
      viewer.remove();
      if (native && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }
  let pending;
  function url(key, value) {
    const u = new URL(location.href);
    for (const p of ['book', 'fossil', 'country']) u.searchParams.delete(p);
    if (key) u.searchParams.set(key, value);
    history.replaceState(history.state, '', u);
  }
  dialog.addEventListener('close', () => {
    pending?.abort();
    if (
      location.search.includes('book=') ||
      location.search.includes('fossil=') ||
      location.search.includes('country=')
    )
      url();
  });
  const tabs =
    '<div class="collectionTabs"><button data-c="book">Animal book</button><button data-c="country">Wildlife by country</button><button data-c="fossil">Fossil hall</button><button data-c="impact">Asteroid impact ↗</button></div>';
  let code = 'IN',
    index = 0,
    group = 'Mammals';
  function open(kind, value) {
    pending?.abort();
    modal(
      'OmniSphere / Collections',
      kind === 'book' ? 'Animal encyclopedia' : kind === 'country' ? 'Wildlife atlas' : 'Dinosaur fossils',
      tabs + '<div id="collection"></div>',
    );
    for (const btn of panel.querySelectorAll('[data-c]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.c === kind));
      btn.onclick = () => {
        if (btn.dataset.c === 'impact') {
          url();
          dialog.close();
          if (document.querySelector('#studio')) window.dispatchEvent(new CustomEvent('jump-impact'));
          else worlds('impact');
        } else open(btn.dataset.c);
      };
    }
    const box = panel.querySelector('#collection');
    const get = (s) => box.querySelector(s);
    if (kind === 'book') return animalBook(box, value, { open, url, inspect, worlds, dialog });
    if (kind === 'fossil') {
      const found = fossils.findIndex((f) => f[0].toLowerCase() === value);
      if (found >= 0) index = found;
      box.innerHTML =
        '<div class="selectors"><button id="prevBone" aria-label="Previous dinosaur">←</button><select aria-label="Dinosaur">' +
        fossils.map(([name], i) => '<option value="' + i + '">' + name + '</option>').join('') +
        '</select><button id="nextBone" aria-label="Next dinosaur">→</button></div><div class="viewBone"><img alt=""></div><div class="line"><span class="boneType"></span><div class="viewerTools"><button id="zoomBone">Zoom in</button><button id="viewBone">Fullscreen</button></div></div><p class="boneFact"></p><div class="byline"></div><div class="boneRail"></div>';
      function render() {
        const [name, era, region, display, fact, author, license, file] = fossils[index];
        url('fossil', name.toLowerCase());
        get('select').value = index;
        const img = get('.viewBone img');
        img.src = photo(name);
        img.alt = name + ' · ' + display;
        get('.viewBone').classList.remove('magnify');
        get('#zoomBone').textContent = 'Zoom in';
        get('.boneType').textContent = era + ' · ' + region;
        get('.boneFact').textContent = display + '. ' + fact;
        get('.byline').replaceChildren(
          link(file, 'Photo by ' + author),
          ' · ',
          link(
            'https://creativecommons.org/licenses/' + license + '/',
            'CC ' + license.replace('/', ' ').toUpperCase(),
          ),
          ' · ',
          link('https://en.wikipedia.org/wiki/' + name, 'Read more ↗'),
        );
        const rail = get('.boneRail');
        Array.from(rail.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
        rail.scrollLeft = rail.children[index].offsetLeft - rail.clientWidth / 2 + 48;
      }
      fossils.forEach(([name], i) => {
        const b = document.createElement('button');
        b.innerHTML = '<img alt="" src="' + photo(name) + '">' + name;
        b.onclick = () => {
          index = i;
          render();
        };
        get('.boneRail').append(b);
      });
      get('select').onchange = (e) => {
        index = Number(e.target.value);
        render();
      };
      for (const [id, d] of [
        ['prevBone', -1],
        ['nextBone', 1],
      ])
        get('#' + id).onclick = () => {
          index = (index + d + fossils.length) % fossils.length;
          render();
        };
      get('#viewBone').onclick = () => inspect(photo(fossils[index][0]), fossils[index][0], get('.byline'));
      get('.viewBone').onclick = get('#zoomBone').onclick = () => {
        const v = get('.viewBone'),
          zoom = v.classList.toggle('magnify');
        get('#zoomBone').textContent = zoom ? 'Fit image' : 'Zoom in';
        v.scrollTo((v.scrollWidth - v.clientWidth) / 2, (v.scrollHeight - v.clientHeight) / 2);
      };
      render();
      return;
    }
    if (Object.hasOwn(snapshot, value)) code = value;
    box.innerHTML =
      '<div class="selectors"><select aria-label="Country or territory">' +
      countries.map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join('') +
      '</select><select aria-label="Animal group">' +
      Object.keys(groups)
        .map((g) => '<option>' + g + '</option>')
        .join('') +
      '</select></div><div class="dataStatus" role="status"></div><div class="speciesRecords"></div><button id="loadMore" hidden>More sightings</button><p class="byline">GBIF observations across ' +
      countries.length +
      ' countries and territories. Sightings can include introduced or captive animals. Coverage varies. Choose a name for more details.</p>';
    const [country, filter] = box.querySelectorAll('select');
    country.value = code;
    filter.value = group;
    country.onchange = () => {
      code = country.value;
      load();
    };
    filter.onchange = () => {
      group = filter.value;
      load();
    };
    const records = get('.speciesRecords'),
      status = get('.dataStatus'),
      more = get('#loadMore');
    let offset = 0;
    const seen = new Set();
    function card(name, taxon, key, speciesKey, image, record) {
      if (!name || !Number.isInteger(key) || !Number.isInteger(speciesKey) || seen.has(name)) return;
      seen.add(name);
      const entry = document.createElement('article');
      const credit = document.createElement('small');
      const src = image?.identifier?.match(
        /^https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/(\d+)\/original\.(jpg|jpeg|png)$/i,
      );
      const rights = image?.license?.match(
        /^https?:\/\/creativecommons.org\/(licenses\/by(?:-sa)?|publicdomain\/zero)\/([0-9.]+)\/?$/,
      );
      if (src && rights && image.creator) {
        const img = new Image();
        img.loading = 'lazy';
        img.alt = name;
        img.referrerPolicy = 'no-referrer';
        img.src = 'https://inaturalist-open-data.s3.amazonaws.com/photos/' + src[1] + '/medium.' + src[2];
        img.onerror = () => {
          view.remove();
          credit.remove();
        };
        const view = document.createElement('button');
        view.className = 'inspectPhoto';
        view.setAttribute('aria-label', 'View photo of ' + name);
        view.onclick = () => inspect(img.src.replace('/medium.', '/large.'), name, credit);
        view.append(img);
        entry.append(view);
        credit.append(
          image.creator + ' · ',
          link(image.license, 'CC ' + rights[1].split('/')[1].toUpperCase() + ' ' + rights[2]),
        );
      }
      const title = document.createElement('button');
      title.textContent = name;
      title.setAttribute('aria-expanded', 'false');
      const note = document.createElement('div');
      note.hidden = true;
      title.onclick = async () => {
        note.hidden = !note.hidden;
        entry.classList.toggle('expanded', !note.hidden);
        title.setAttribute('aria-expanded', String(!note.hidden));
        if (note.hidden || note.childNodes.length) return;
        const local = profileFor(name);
        const classes = {
          Aves: 'a bird',
          Mammalia: 'a mammal',
          Reptilia: 'a reptile',
          Squamata: 'a lizard or snake relative',
          Amphibia: 'an amphibian',
          Insecta: 'an insect',
          Arachnida: 'an arachnid',
          Actinopterygii: 'a ray-finned fish',
          Gastropoda: 'a snail or slug',
          Bivalvia: 'a two-shelled mollusk',
        };
        const intro = document.createElement('p');
        intro.textContent =
          local?.intro ||
          name +
            ' is ' +
            (classes[taxon] || 'an animal') +
            (record?.family ? ' in the family ' + record.family : '') +
            '.';
        const sighting = document.createElement('p');
        sighting.textContent =
          'Recorded in ' + regions.of(code) + (record?.year ? ' in ' + record.year : '') + '.';
        note.append(intro, sighting);
        if (local) {
          const read = document.createElement('button');
          read.textContent = 'Read full profile';
          read.onclick = () => open('book', local.id);
          note.append(read);
        }
        note.append(
          link('https://www.gbif.org/species/' + speciesKey, 'GBIF species ↗'),
          ' · ',
          link('https://en.wikipedia.org/wiki/' + encodeURIComponent(name), 'Wikipedia ↗'),
        );
        try {
          const res = await fetch(
            'https://en.wikipedia.org/api/rest_v1/page/summary/' +
              encodeURIComponent(name.replaceAll(' ', '_')),
          );
          if (!res.ok) return;
          const data = await res.json();
          if (!local && data.type === 'standard' && data.extract) {
            intro.textContent =
              data.title +
              ' - ' +
              (data.extract.match(/^.{1,420}?[.!?](?=\s|$)/)?.[0] || data.description || intro.textContent);
            note.append(' / ', link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'));
          }
        } catch {}
      };
      const detail = document.createElement('small');
      detail.append((taxon || 'Animal') + ' · ', link('https://www.gbif.org/occurrence/' + key, 'Record ↗'));
      entry.append(title, detail, note, credit);
      records.append(entry);
    }
    async function load(append = false) {
      pending?.abort();
      const controller = (pending = new AbortController());
      const timer = setTimeout(() => controller.abort(), 14000);
      url('country', code);
      more.hidden = true;
      if (!append) {
        offset = 0;
        records.replaceChildren();
        seen.clear();
      }
      status.textContent = 'Looking up ' + regions.of(code) + ' in GBIF…';
      const params = new URLSearchParams({
        country: code,
        kingdomKey: '1',
        occurrenceStatus: 'present',
        mediaType: 'StillImage',
        limit: '80',
        offset: String(offset),
      });
      if (groups[group]) params.set('classKey', groups[group]);
      try {
        const r = await fetch(base + params, { signal: controller.signal });
        if (!r.ok) throw Error();
        const result = await r.json();
        if (pending !== controller || !box.isConnected) return;
        const sorted = result.results.sort(
          (a, b) =>
            Number(/by\/|by-sa\/|zero\//.test(b.media?.[0]?.license)) -
            Number(/by\/|by-sa\/|zero\//.test(a.media?.[0]?.license)),
        );
        for (const x of sorted) card(x.species, x.class || x.phylum, x.key, x.speciesKey, x.media?.[0], x);
        offset += result.results.length;
        more.hidden = result.endOfRecords || offset >= 100000;
        status.textContent =
          seen.size + ' species shown · ' + result.count.toLocaleString('en') + ' GBIF records with media';
        if (!seen.size) status.textContent = 'No matching species on this page. Try another group or location.';
      } catch {
        if (pending !== controller || !box.isConnected) return;
        if (!append) {
          for (const row of snapshot[code]) card(...row);
          status.textContent = seen.size
            ? 'Saved sample · all animal groups · GBIF offline records'
            : 'No saved sample. Reconnect to browse GBIF.';
        } else {
          more.hidden = false;
          status.textContent = 'Could not load the next page. Try again.';
        }
      } finally {
        clearTimeout(timer);
      }
    }
    more.onclick = () => load(true);
    load();
  }
  return open;
}
