export const species = [
  {
    id: 'whale',
    name: 'Blue Whale',
    latin: 'Balaenoptera musculus',
    habitat: 'Open ocean',
    loc: 'North Atlantic',
    coords: [34, -33],
    type: 'Mammal',
    size: 26,
    weight: '130 t',
    range: 300,
    speed: 2.5,
    bpm: 11,
    power: 40000,
    temp: 10,
    desc: 'The largest animal ever known to live on Earth. Follow the slow pulse of a giant through the open Atlantic.',
    focus: 'Acoustic field',
    sense: 'Low-frequency calls can travel far underwater. Rings illustrate sound spreading from a call.',
    fact: 'A single tagged blue whale reached just two heartbeats per minute during a dive.',
    diet: ['Krill', 'Kelp', 'Jellyfish'],
    clue: 'A swarm of tiny crustaceans disappears. Which food source would this filter feeder miss?',
    color: '#53ecd7',
  },
  {
    id: 'shark',
    name: 'Great White Shark',
    latin: 'Carcharodon carcharias',
    habitat: 'Coastal ocean',
    loc: 'Cape coast',
    coords: [-34, 19],
    type: 'Fish',
    size: 5,
    weight: '1.1 t',
    range: 500,
    speed: 3,
    bpm: 38,
    power: 1250,
    temp: 17,
    desc: 'Beneath the surface, even a hidden animal gives itself away. Explore the electric sense of an apex predator.',
    focus: 'Electroreception',
    sense:
      'Pores around the snout detect weak electric fields. Luminous arcs represent the signal from nearby prey.',
    fact: 'The ampullae of Lorenzini can pick up weak electric fields around other animals.',
    diet: ['Seals', 'Sea grasses', 'Plankton'],
    clue: 'The adult predator has lost a source of fat-rich prey near a coastal rookery. Which link is missing?',
    color: '#68baff',
  },
  {
    id: 'falcon',
    name: 'Peregrine Falcon',
    latin: 'Falco peregrinus',
    habitat: 'High cliffs',
    loc: 'Scottish Highlands',
    coords: [57, -5],
    type: 'Bird',
    size: 0.45,
    weight: '900 g',
    range: 0,
    speed: 16,
    bpm: 265,
    power: 27,
    temp: 14,
    desc: 'From a cliff edge to a gravity-powered dive. Meet the hunter that can exceed 300 km/h in a stoop.',
    focus: 'Raptor vision',
    sense:
      'Magnification stands in for high visual acuity. Drag to examine the feather structure at close range.',
    fact: 'Peregrines fold their wings into a streamlined profile during a hunting dive.',
    diet: ['Pigeons', 'Krill', 'Nectar'],
    clue: 'A flock that normally crosses the cliffs has vanished. What prey does this hunter catch in flight?',
    color: '#a1caff',
  },
  {
    id: 'bee',
    name: 'Honeybee',
    latin: 'Apis mellifera',
    habitat: 'Wild meadows',
    loc: 'Provence',
    coords: [44, 5],
    type: 'Insect',
    size: 0.014,
    weight: '100 mg',
    range: 0,
    speed: 5,
    bpm: 145,
    power: 0.066,
    temp: 25,
    desc: 'Step between the petals. Discover the hidden patterns that guide a pollinator from flower to flower.',
    focus: 'Ultraviolet guides',
    sense:
      'False colors reveal a nectar guide on the flower. Bees can perceive ultraviolet wavelengths invisible to humans.',
    fact: 'Two pairs of wings hook together in flight. The dorsal blood vessel pulses along the abdomen.',
    diet: ['Nectar', 'Mussels', 'Minnows'],
    clue: 'Local blossoms have closed. Which source of flight energy can the workers no longer collect?',
    color: '#ffc16e',
  },
  {
    id: 'bear',
    name: 'Tardigrade',
    latin: 'Milnesium tardigradum',
    habitat: 'Moss film',
    loc: 'Iceland',
    coords: [65, -21],
    type: 'Microfauna',
    size: 0.0006,
    weight: '~1 µg',
    range: 0,
    speed: 0.00012,
    bpm: null,
    power: null,
    temp: 16,
    desc: 'A world inside a drop of water. Trace the eight clawed legs of a tiny predator moving through damp moss.',
    focus: 'Contact field',
    sense:
      'A diagram of contact with the water film. Highlights show the reach of the legs, not a literal view of its senses.',
    fact: 'A tardigrade has no heart. Gases diffuse through its body surface.',
    diet: ['Rotifers', 'Penguins', 'Sunflower seeds'],
    clue: 'A moss film has lost a microscopic prey animal. Which one could this predatory water bear eat?',
    color: '#c7a4ff',
  },
];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const measure = (m) =>
  m >= 1
    ? +m.toPrecision(3) + ' m'
    : m >= 0.1
      ? +(m * 100).toPrecision(3) + ' cm'
      : +(m * 1000).toPrecision(3) + ' mm';
export const layers = ['Surface', 'Muscles', 'Skeleton', 'Organs', 'Nerves'];
export function layerNames(s) {
  const names = [...layers];
  if (s.id === 'shark') names[2] = 'Cartilage';
  if (s.id === 'bee') names[2] = 'Exoskeleton';
  if (s.id === 'bear') names[2] = 'Cuticle';
  return names;
}
export const teaching = [
  [
    'Baleen filters small prey as the tongue expels water.',
    'Powerful trunk muscles drive the flukes up and down.',
    'Finger bones support the broad front flippers.',
    'The heart slows as the whale descends on a dive.',
    'The spinal cord carries signals to muscles along the body.',
  ],
  [
    'A pale belly and dark back help conceal the animal.',
    'Muscles bend the tail from side to side.',
    'Flexible cartilage forms the internal skeleton.',
    'Blood passes through the heart and into the gills.',
    'Sensory nerves carry electric signals from pores on the snout.',
  ],
  [
    'Long, pointed wings help the bird steer at speed.',
    'Chest muscles power the downstroke.',
    'The wing folds at the elbow and wrist.',
    'A four-chambered heart fuels the flight muscles.',
    'The optic nerves connect the large eyes to the brain.',
  ],
  [
    'Branched hairs collect pollen in flight.',
    'Thoracic muscles drive the wings.',
    'An outer shell provides attachment points for muscles.',
    'A dorsal vessel pumps hemolymph forward.',
    'A ventral nerve cord connects groups of nerve cells.',
  ],
  [
    'Eight limbs end in tiny curved claws.',
    'Bands of muscle pull against fluid pressure.',
    'The flexible cuticle surrounds a fluid-supported body.',
    'The gut occupies much of the body. There is no heart.',
    'Four trunk ganglia lie along a ventral nerve cord.',
  ],
];
export function habitat(s) {
  return {
    temperature: s.temp,
    depth: s.id === 'whale' ? 45 : s.id === 'shark' ? 12 : 0,
    gravity: 1,
    oxygen: 100,
  };
}
// Purposefully simple responses for classroom experiments, never physiological predictions.
export function simulate(s, e, time, mod = 1) {
  const dive = s.range ? e.depth / s.range : 0,
    delta = e.temperature - s.temp;
  const stress =
    Math.abs(delta) / 32 +
    Math.max(0, 100 - e.oxygen) / 115 +
    Math.abs(e.gravity - 1) * 0.32 +
    Math.max(0, dive - 0.6) * 0.78;
  const pulse =
    s.bpm === null
      ? null
      : Math.max(
          2,
          Math.round(
            s.bpm *
              (1 + 0.035 * Math.sin(time * 1.1) + 0.011 * delta + stress * 0.23) *
              (s.id === 'whale' ? 1 - 0.7 * clamp(dive) : 1) *
              clamp(mod, 0.5, 1.6),
          ),
        );
  return {
    bpm: pulse,
    speed: s.speed * mod * (0.98 + 0.06 * Math.sin(time * 0.95)) * clamp(1 - stress * 0.62, 0.08, 1.1),
    watts: s.power === null ? null : s.power * (1 + stress * 0.58) * mod,
    condition: Math.round(100 * clamp(1 - stress * 0.83)),
    lift: Math.round((1 - e.gravity) * 100 - e.depth * 0.07 - delta * 0.32),
    stress,
  };
}
export function search(q) {
  const terms = q
    .toLowerCase()
    .replace(/show:|compare:/g, '')
    .trim()
    .split(/\s+(?:and|vs)\s+/);
  const matches = (s, v) => {
    v = v.replace(/\bspeed\b/g, '').trim();
    const m = v.match(/^(depth|size|length)\s*([<>]=?|=)\s*([\d.]+)\s*(mm|cm|m)?$/);
    if (m) {
      const n = m[1] === 'depth' ? s.range : s.size,
        k = +m[3] * ({ mm: 0.001, cm: 0.01 }[m[4]] || 1);
      return { '<': n < k, '>': n > k, '<=': n <= k, '>=': n >= k, '=': n === k }[m[2]];
    }
    return [
      s.id,
      s.name,
      s.latin,
      s.habitat,
      s.loc,
      s.type,
      s.focus,
      s.range ? 'marine ocean' : 'land',
      s.id === 'bear' ? 'water bear' : '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(v);
  };
  return species.filter((s) =>
    /\bvs\b/i.test(q) ? terms.some((t) => matches(s, t)) : terms.every((t) => matches(s, t)),
  );
}
