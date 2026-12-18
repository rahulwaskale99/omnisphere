import { chapters, wonders } from '../features/Chapters';
export function SpatialCommandPalette(context: Record<string, any>) {
  const { worlds, icon, modal, esc, $, search, panel, measure, cards, species, dialog, st, select, on } =
    context;
  function command(q = '') {
    modal(
      'Atlas  /  command palette',
      'Find a species',
      '<input id="query" autocomplete="off" aria-label="Search atlas" placeholder="Species, habitat or query…" value="' +
        esc(q) +
        '"><div class="tiles">' +
        [
          'show: ocean AND depth > 200m',
          'compare: whale vs falcon speed',
          'size < 2cm',
          'bioluminescent AND depth > 2000m',
          'era: cretaceous',
        ]
          .map((s) => '<button>' + esc(s) + '</button>')
          .join('') +
        '</div><div class="stack" id="searchPanel"></div><p class="caption">Five starter species plus Worlds. Depth queries use the preset dive range. Compare shows illustrative cruising speeds.</p>',
    );
    const input = $('query');
    function results() {
      const q = input.value,
        found = search(q);
      const extra = [
        ...Object.entries(chapters).map(([id, c]) => [
          id,
          c.name,
          (
            c.place +
            ' ' +
            (id in wonders ? '7 wonders architecture construction' : 'space formation origins') +
            ' ' +
            c.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          ).toLowerCase(),
        ]),
        ['tiger', 'Bengal tiger', 'big cat panthera tigris forest stripes'],
        ['lion', 'African lion', 'big cat panthera leo savanna mane'],
        ['squid', 'Vampire squid', 'deep sea marine ocean bioluminescent alien cephalopod'],
        ['angler', 'Black seadevil', 'deep sea marine ocean bioluminescent alien anglerfish'],
        ['comb', 'Bloody-belly comb jelly', 'deep sea marine ocean alien ctenophore rainbow'],
        ['jelly', 'Crown jelly', 'bioluminescent marine ocean 3000m'],
        ['sequoia', 'Giant sequoia', 'forest tree'],
        ['rex', 'T. rex', 'tyrannosaurus era: cretaceous'],
        ['cells', 'Human blood', 'cells cellular'],
      ].filter(
        ([id, label, tags]) =>
          q.trim() &&
          q
            .toLowerCase()
            .replace('show:', '')
            .split(/ +and +/)
            .every((term) => {
              const n = term.trim().match(/^depth *> *(\d+)m?$/);
              return n
                ? +n[1] < ({ jelly: 3000, angler: 1200, squid: 900, comb: 1100 }[id] ?? 0)
                : (id + ' ' + label.toLowerCase() + ' ' + tags).includes(term.trim());
            }),
      );
      const compare = /\bvs\b/i.test(q);
      $('searchPanel').innerHTML =
        found
          .map(
            (s) =>
              '<button class="row" data-key="' +
              s.id +
              '"><img alt="" src="' +
              cards[species.indexOf(s)].querySelector('img').getAttribute('src') +
              '"><span><strong>' +
              s.name +
              '</strong><small>' +
              s.loc +
              ' · ' +
              measure(s.size) +
              '</small></span><i>' +
              (compare ? s.speed + ' m/s' : icon('arrow')) +
              '</i></button>',
          )
          .join('') || '<p>No match in this atlas. Try a habitat or a smaller depth.</p>';
      if (extra.length && !found.length) $('searchPanel').replaceChildren();
      for (const [id, title, tags] of extra) {
        const b = document.createElement('button');
        b.className = 'row';
        b.textContent = title + ' · Worlds';
        b.onclick = () => {
          dialog.close();
          worlds(id);
        };
        $('searchPanel').append(b);
      }
      for (const el of $('searchPanel').children)
        if (el.dataset.key)
          el.onclick = () => {
            const i = species.findIndex((s) => s.id === el.dataset.key);
            dialog.close();
            select(i);
            if (!st.lab && q.trim())
              st.hidden = new Set(species.map((s, j) => (found.includes(s) ? -1 : j)).filter((j) => j >= 0));
          };
    }
    input.oninput = results;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') $('searchPanel').querySelector('button')?.click();
    };
    for (const b of panel.querySelectorAll('.tiles button'))
      b.onclick = () => {
        input.value = b.textContent;
        results();
      };
    results();
    input.focus();
  }
  on('search', () => command());
  on('switch', () => command());

  return { command };
}
