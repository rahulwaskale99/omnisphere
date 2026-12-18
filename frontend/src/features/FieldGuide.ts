import { profiles } from './NaturalHistory';
import { chapters, origins } from './Chapters';
import type { World } from '../store/useOmniStore';
import { species } from '../data.js';

const mbari = 'https://www.mbari.org/animal/';
const zoo = 'https://animals.sandiegozoo.org/animals/';
const noaa = 'https://www.fisheries.noaa.gov/species/';
type Page = {
  name: string;
  latin: string;
  location: string;
  food: string;
  fact: string;
  question: string;
  answer: string;
  other: [string, string];
  source: string;
};
function page(
  name: string,
  latin: string,
  location: string,
  food: string,
  fact: string,
  question: string,
  answer: string,
  other: [string, string],
  source: string,
): Page {
  return { name, latin, location, food, fact, question, answer, other, source };
}
function atlas(
  id: string,
  food: string,
  question: string,
  answer: string,
  other: [string, string],
  source: string,
) {
  const s = species.find((x) => x.id === id);
  return page(s.name, s.latin, s.habitat, food, s.fact, question, answer, other, source);
}
export const pages: Record<World, Page> = {
  ...(Object.fromEntries(
    Object.entries(chapters).map(([id, c]) => [
      id,
      page(
        c.name,
        id in origins ? 'Planetary science' : 'New Seven Wonders',
        c.place,
        c.material,
        c.steps.join(' '),
        c.question,
        c.answer,
        c.other,
        c.source,
      ),
    ]),
  ) as Record<keyof typeof chapters, Page>),
  tiger: page(
    'Bengal tiger',
    'Panthera tigris',
    'South Asian forests and grasslands',
    'Deer and wild pigs',
    'Look at the stripes along the ribs. In tall grass they break up the outline of a crouching tiger, making an ambush harder to spot.',
    'What do the stripes help hide?',
    'Body outline',
    ['Paw prints', 'Scent'],
    zoo + 'tiger',
  ),
  lion: page(
    'African lion',
    'Panthera leo',
    'African grasslands and woodlands',
    'Zebras and antelopes',
    'A lion pride is a family. Sisters, mothers and cousins often stay together and raise their cubs side by side.',
    'What is a group of lions called?',
    'Pride',
    ['Pack', 'Herd'],
    zoo + 'lion',
  ),
  squid: page(
    'Vampire squid',
    'Vampyroteuthis infernalis',
    'Oxygen-poor midwater',
    'Marine snow',
    'Watch the long threads trailing past the arms. They collect scraps of organic matter drifting down from the ocean above.',
    'What is marine snow?',
    'Sinking debris',
    ['Ice crystals', 'Salt bubbles'],
    mbari + 'vampire-squid/',
  ),
  angler: page(
    'Black seadevil',
    'Melanocetus',
    'Deep ocean',
    'Small fish',
    'Follow the light above her teeth. A female seadevil carries a glowing lure that draws curious prey close to her mouth.',
    'What does the glowing lure attract?',
    'Prey',
    ['Sunlight', 'Oxygen'],
    'https://www.mbari.org/news/amazing-black-sea-devil-anglerfish-observed-in-monterey-bay/',
  ),
  comb: page(
    'Bloody-belly comb jelly',
    'Lampocteis cruentiventer',
    'Ocean midwater',
    'Tiny drifting animals',
    'A glowing meal could give away a transparent hunter. The deep red stomach masks the light from prey it has swallowed.',
    'What hides the glow of a meal?',
    'Red stomach',
    ['Comb rows', 'Fins'],
    mbari + 'bloody-belly-comb-jelly/',
  ),
  jelly: page(
    'Crown jelly',
    'Atolla spp.',
    'Deep ocean midwater',
    'Plankton and small crustaceans',
    'Some crown jellies trail one very long tentacle. Scientists think it helps them catch food in the dark.',
    'What might the long tentacle do?',
    'Catch food',
    ['Store oxygen', 'Measure time'],
    mbari + 'deep-sea-crown-jelly/',
  ),
  rex: page(
    'T. rex',
    'Tyrannosaurus rex',
    'Late Cretaceous North America',
    'Meat from other dinosaurs',
    'Look along the jaw. Serrated teeth tore off chunks of meat that T. rex could swallow whole.',
    'Which edge helped tear meat?',
    'Serrated',
    ['Flat', 'Smooth'],
    'https://www.amnh.org/dinosaurs/tyrannosaurus-rex',
  ),
  cells: page(
    'Human blood',
    'Red blood cells',
    'Blood vessels',
    'Oxygen transport',
    'Zoom into the figure to find the red cells. Inside each one, a protein called hemoglobin carries oxygen from your lungs to your tissues.',
    'Which protein carries oxygen?',
    'Hemoglobin',
    ['Collagen', 'Keratin'],
    'https://www.hematology.org/Resources/Patients/Blood-Basics',
  ),
  sequoia: page(
    'Giant sequoia',
    'Sequoiadendron giganteum',
    'California’s Sierra Nevada',
    'Sunlight, water and carbon dioxide',
    'After a fire, giant sequoias can release many seeds. The first year can bring a wave of new seedlings.',
    'What can trigger a large seed release?',
    'Fire',
    ['Moonlight', 'Frost'],
    'https://www.nps.gov/seki/learn/burned-area-response-and-rehabilitation.htm',
  ),
  whale: atlas(
    'whale',
    'Mostly krill',
    'What makes up most of a blue whale’s diet?',
    'Krill',
    ['Kelp', 'Seals'],
    noaa + 'blue-whale',
  ),
  shark: atlas(
    'shark',
    'Fish and marine mammals',
    'Which signal can the ampullae detect?',
    'Electric fields',
    ['Moonlight', 'Bird calls'],
    'https://www.floridamuseum.ufl.edu/discover-fish/sharks/shark-biology/',
  ),
  falcon: atlas(
    'falcon',
    'Mostly birds',
    'How does a peregrine streamline its dive?',
    'Folds wings',
    ['Spreads wings', 'Lowers feet'],
    'https://www.allaboutbirds.org/guide/peregrine_falcon/overview',
  ),
  bee: atlas(
    'bee',
    'Nectar and pollen',
    'How many pairs of wings hook together?',
    'Two',
    ['One', 'Three'],
    'https://extension.psu.edu/common-social-bees-and-wasps-of-pennsylvania-behavior-lifecycle-and-management',
  ),
  bear: atlas(
    'bear',
    'Rotifers and other tiny animals',
    'How do gases move through a water bear’s skin?',
    'Diffusion',
    ['Gills', 'Lungs'],
    'https://animaldiversity.org/accounts/Milnesium_tardigradum/',
  ),
};

const completed = new Set<World>();
const key = (id: World) => 'omnisphere.guide.v1.' + id;
const ids = Object.keys(pages) as World[];
try {
  for (const id of ids) if (localStorage.getItem(key(id)) === '1') completed.add(id);
} catch {
  /* Session progress still works. */
}

export function guide(id: World) {
  const p = pages[id];
  const choices = [...p.other];
  choices.splice(Math.floor(Math.random() * 3), 0, p.answer);
  const section = document.createElement('section');
  section.className = 'fieldGuide';
  // Copy is bundled with the atlas. No location or user input enters the template.
  section.innerHTML = `
 <i>${p.latin}</i>
 ${profiles[id] ? '<p class="guideIntro">' + profiles[id][1] + '</p>' : ''}
 <dl><div><dt>${id in chapters ? 'Setting' : id === 'cells' ? 'Location' : 'Habitat'}</dt><dd>${p.location}</dd></div>
 <div><dt>${id in chapters ? 'Materials' : id === 'cells' ? 'Role' : id === 'sequoia' ? 'Growth needs' : 'Diet'}</dt><dd>${p.food}</dd></div></dl>
 <p>${p.fact}</p>
 ${id in chapters ? '<aside>Illustrative stages and interiors. The sequence is simplified and the model is not to scale.</aside>' : ''}
 <div class="fieldTest">
 <div class="line"><b>Quick quiz</b><small></small></div>
 <strong>${p.question}</strong>
 <div class="fieldChoices">${choices.map((x) => '<button>' + x + '</button>').join('')}</div>
 <span role="status"></span>
 </div>
 <a href="${p.source}" target="_blank" rel="noopener">Read more at ${new URL(p.source).hostname.replace(/^www\./, '')} ↗</a>`;
  const score = () =>
    (section.querySelector('small').textContent =
      (completed.has(id) ? '✓ ' : '') + completed.size + ' / ' + ids.length + ' solved');
  score();
  const buttons = section.querySelectorAll('button');
  const status = section.querySelector('[role=status]');
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        const correct = choices[i] === p.answer;
        b.className = correct ? 'right' : 'wrong';
        b.disabled = true;
        if (!correct) {
          status.textContent = 'Try again. Look for a clue above.';
          return;
        }
        buttons.forEach((x) => (x.disabled = true));
        completed.add(id);
        try {
          localStorage.setItem(key(id), '1');
        } catch {
          /* Storage can be disabled. */
        }
        score();
        status.textContent =
          completed.size === ids.length
            ? 'Correct! You solved every field quiz.'
            : 'Correct! ' + p.answer + ' is the answer.';
      }),
  );
  if (profiles[id]) {
    const reader = document.createElement('button');
    reader.className = 'secondary';
    reader.textContent = 'Read encyclopedia page';
    reader.onclick = () => window['openCollection']('book', id);
    section.querySelector('dl').before(reader);
  }
  return section;
}
