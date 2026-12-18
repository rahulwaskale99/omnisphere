import { pages } from './FieldGuide';
import { profiles, additions } from './NaturalHistory';
import { plates } from './plates';
import { fossils } from './fossils';

const prehistoric = {
  Triceratops: [
    'A four-legged plant eater with a bony shield behind its head and three horns on its face. Its beak clipped vegetation, and rows of teeth sliced the pieces smaller.',
    'Plants',
  ],
  Stegosaurus: [
    'A plant-eating dinosaur with a small head, tall back plates and a spiked tail. The plates grew in its skin, so reconstructing their original arrangement took detective work.',
    'Low-growing plants',
  ],
  Diplodocus: [
    'A long-necked dinosaur called a sauropod. Four sturdy legs carried its body. Small peg-like teeth at the front of its jaws could strip leaves from stems.',
    'Leaves and shoots',
  ],
  Allosaurus: [
    'A large predatory dinosaur that walked on two legs. Curved teeth with saw-like edges cut meat. It lived millions of years before Tyrannosaurus.',
    'Meat',
  ],
  Velociraptor: [
    'A small feathered hunter from the deserts of ancient Asia. Bumps on a forearm bone show where large feathers attached.',
    'Small animals',
  ],
  Ankylosaurus: [
    'A broad, low plant eater with bony armor embedded in its skin. A heavy club on the end of the tail may have helped defend it from predators.',
    'Low-growing plants',
  ],
  Spinosaurus: [
    'A large African predator with long jaws and cone-shaped teeth suited to catching fish. Scientists still debate how it moved through water.',
    'Fish and other animals',
  ],
  Iguanodon: [
    'A large plant eater with a beak at the front of its mouth and grinding teeth farther back. Its hands could help support its weight.',
    'Plants',
  ],
  Brachiosaurus: [
    'A giant plant eater whose long front legs and raised shoulders let it reach high into trees. It belonged to the same broad group of long-necked dinosaurs as Diplodocus.',
    'Leaves and shoots',
  ],
  Parasaurolophus: [
    'A duck-billed dinosaur that used a broad beak to gather plants. Rows of tightly packed teeth broke tough vegetation into smaller pieces.',
    'Plants',
  ],
  Archaeopteryx: [
    'An early bird with feathered wings, teeth and a long bony tail. Its mixture of features helps explain the evolutionary connection between birds and other dinosaurs.',
    'Probably insects and small animals',
  ],
};
const entries = {};
for (const [id, profile] of Object.entries(profiles)) {
  const [group, intro, heading, text, note, term, meaning] = profile;
  const p = pages[id] || {};
  const [name, latin, location, food, source] = additions[id] || [
    p.name,
    p.latin,
    p.location,
    p.food,
    p.source,
  ];
  const plate = plates[id];
  entries[id] = {
    id,
    name,
    latin,
    location,
    food,
    source,
    group,
    intro,
    heading,
    text,
    note,
    term,
    meaning,
    image: 'assets/' + (plate ? 'plate-' : '') + id + (['bear', 'angler'].includes(id) ? '.png' : '.jpg'),
    credit: plate?.[0] || 'Image credits',
    creditUrl: plate?.[2] || 'credits.html',
    world: !!pages[id],
  };
}
for (const [name, era, location, display, fact, creator, license, url] of fossils) {
  const id = name === 'Tyrannosaurus' ? 'rex' : name.toLowerCase();
  const [intro, food] = prehistoric[name] || [entries.rex.intro, entries.rex.food];
  entries[id] = {
    ...entries[id],
    id,
    group: 'Dinosaurs',
    name: id === 'rex' ? 'Tyrannosaurus rex' : name,
    latin: era,
    location,
    food,
    intro,
    image: 'assets/fossil-' + name.toLowerCase() + '.jpg',
    credit: creator,
    creditUrl: url,
    fossil: name.toLowerCase(),
    heading: entries[id]?.heading || 'Reading the bones',
    text: entries[id]?.text || fact,
    note: display + '. ' + (id === 'rex' ? fact : ''),
    source: entries[id]?.source || 'https://www.nhm.ac.uk/discover/dino-directory/' + id + '.html',
  };
}
const all = Object.values(entries).sort((a, b) => a.name.localeCompare(b.name));
const saved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('omni.bookmarks') || '[]'))
    if (Object.hasOwn(entries, id)) saved.add(id);
} catch {}
export function animalBook(box, initial, { open, url, inspect, worlds, dialog }) {
  let current = Object.hasOwn(entries, initial) ? entries[initial] : entries.tiger;
  let visible = all;
  box.innerHTML = `<div class="bookWrap"><aside class="bookIndex"><input type="search" id="bookFind" placeholder="Find an animal…" aria-label="Find an animal">
 <select aria-label="Book chapter"><option value="">All chapters</option>${[...new Set(all.map((p) => p.group))]
   .sort()
   .map((g) => '<option>' + g + '</option>')
   .join('')}<option>Saved</option></select>
 <div class="bookContents"></div></aside>
 <div class="bookPage" aria-live="polite"></div></div>`;
  const get = (s) => box.querySelector(s);
  const find = get('#bookFind'),
    chapter = get('select'),
    contents = get('.bookContents'),
    page = get('.bookPage');
  function index() {
    const term = find.value.trim().toLowerCase();
    visible = all.filter(
      (p) =>
        (!chapter.value || p.group === chapter.value || (chapter.value === 'Saved' && saved.has(p.id))) &&
        [p.name, p.latin, p.group, p.food, p.location, p.intro, p.term].join(' ').toLowerCase().includes(term),
    );
    if (term)
      visible.sort(
        (a, b) => Number(b.name.toLowerCase().includes(term)) - Number(a.name.toLowerCase().includes(term)),
      );
    contents.innerHTML = visible
      .map(
        (p) =>
          `<button data-entry="${p.id}" aria-pressed="${current === p}"><img src="${p.image}" alt=""><span>${p.name}${saved.has(p.id) ? ' ★' : ''}</span></button>`,
      )
      .join('');
    if (!visible.length)
      contents.textContent =
        chapter.value === 'Saved' ? 'No matching bookmarks.' : 'No matches. Try a different name or chapter.';
    for (const b of contents.children) b.onclick = () => show(entries[b.dataset.entry]);
  }
  function show(p) {
    current = p;
    url('book', p.id);
    index();
    const active = contents.querySelector('[aria-pressed=true]');
    if (active) {
      contents.scrollTop = active.offsetTop - contents.clientHeight / 2 + 24;
      contents.scrollLeft = active.offsetLeft - contents.clientWidth / 2 + 50;
    }
    page.hidden = false;
    page.innerHTML = `<div class="folio"><span>${p.group} &nbsp; / &nbsp; ${String(all.indexOf(p) + 1).padStart(2, '0')} of ${all.length}</span><button id="bookmark" aria-pressed="${saved.has(p.id)}">${saved.has(p.id) ? '★ Saved' : '☆ Save'}</button></div>
 <h3>${p.name}</h3><em>${p.latin}</em>
 <div class="bookLead"><figure><button aria-label="Enlarge illustration"><img src="${p.image}" alt="${p.name}"></button><figcaption><a target="_blank" rel="noopener" href="${p.creditUrl}">${p.credit} ↗</a></figcaption></figure>
 <div><p>${p.intro}</p><dl><dt>${p.fossil ? 'Fossil region' : 'Habitat'}</dt><dd>${p.location}</dd><dt>Diet</dt><dd>${p.food}</dd></dl></div></div>
 <h4>${p.heading}</h4><p>${p.text}</p>
 <p class="bookNote"><b>${p.fossil ? 'Museum label' : 'Field note'}</b> &nbsp;${p.note}</p>
 ${p.term ? '<details><summary>Word guide · ' + p.term + '</summary><p>' + p.meaning + '</p></details>' : ''}
 <div class="bookLinks"><a href="${p.source}" target="_blank" rel="noopener">Further reading ↗</a>
 ${p.fossil ? '<button id="openBone">Fossil hall</button>' : ''}
 ${p.world ? '<button id="openStudy">Explore in 3D</button>' : ''}</div>
 <div class="turnPage"><button aria-label="Previous page">← Previous</button><button aria-label="Next page">Next →</button></div>`;
    get('figure button').onclick = () => inspect(p.image, p.name, get('figcaption'));
    get('#bookmark').onclick = (e) => {
      if (saved.has(p.id)) saved.delete(p.id);
      else saved.add(p.id);
      try {
        localStorage.setItem('omni.bookmarks', JSON.stringify([...saved]));
      } catch {}
      e.currentTarget.textContent = saved.has(p.id) ? '★ Saved' : '☆ Save';
      e.currentTarget.setAttribute('aria-pressed', String(saved.has(p.id)));
      if (chapter.value === 'Saved') filter();
      else index();
    };
    if (p.fossil) get('#openBone').onclick = () => open('fossil', p.fossil);
    if (p.world)
      get('#openStudy').onclick = () => {
        url();
        dialog.close();
        if (document.querySelector('#studio'))
          window.dispatchEvent(new CustomEvent('open-animal', { detail: p.id }));
        else worlds(p.id);
      };
    page.querySelectorAll('.turnPage button').forEach((b, i) => {
      b.disabled = visible.length < 2;
      b.onclick = () => show(visible[(visible.indexOf(p) + (i ? 1 : -1) + visible.length) % visible.length]);
    });
    page.scrollTop = 0;
    dialog.scrollTop = 0;
  }
  function filter() {
    index();
    if (visible.length) show(visible[0]);
    else page.hidden = true;
  }
  find.oninput = filter;
  chapter.onchange = filter;
  show(current);
}
export const profileFor = (name) => all.find((p) => p.latin === name);
