import { collections } from './features/Collections';
import { guide, pages } from './features/FieldGuide';
import { cartridgeWorker } from './dev/WasmCartridgeLoader';
import { createScaleGrid, scaleTree } from './engine/TrueScaleArena';
import { stops, unitToLayer } from './engine/XRayAnatomyShader';
import { ClassroomMysteryMode } from './features/ClassroomMysteryMode';
import { HoloCardExporter } from './features/HoloCardExporter';
import { SpatialCommandPalette } from './dev/SpatialCommandPalette';
import { WhatIfEnvironmentLab } from './features/WhatIfEnvironmentLab';
import {
  createElement,
  Earth,
  ScanLine,
  GraduationCap,
  Search,
  VolumeX,
  Volume2,
  Maximize,
  Minimize,
  Ellipsis,
  Box,
  ArrowRight,
  BookOpen,
  Sun,
  Crosshair,
  Layers,
  Mouse,
  Hand,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ChevronDown,
  ArrowUpRight,
  Pause,
  Play,
  SlidersHorizontal,
  Ruler,
  Eye,
  RotateCcw,
  Camera,
  Code2,
  Github,
  X,
  Download,
  Link2,
  Send,
  Share2,
  Check,
  Activity,
  Waves,
  Compass,
  Dna,
  Target,
  Move3d,
  Upload,
  Clock,
  Copy,
  Lightbulb,
  Code,
  Focus,
  ChevronUp,
} from 'lucide';
import { species, measure, clamp, simulate, habitat, layerNames, teaching, search } from './data.js';
import { makeWorld } from './engine/CosmicToCellularCamera';
import { animal, reference, references, discard } from './engine/BiomechanicsXRayShader';
import { fieldOverlay, surroundings } from './features/SensoryVisionPostFX';
const $ = (id) => document.getElementById(id),
  on = (id, fn) => ($(id).onclick = fn);
const defs = {
  globe: Earth,
  scan: ScanLine,
  class: GraduationCap,
  search: Search,
  mute: VolumeX,
  audio: Volume2,
  expand: Maximize,
  shrink: Minimize,
  more: Ellipsis,
  box: Box,
  arrow: ArrowRight,
  book: BookOpen,
  sun: Sun,
  focus: Crosshair,
  layers: Layers,
  mouse: Mouse,
  hand: Hand,
  left: ChevronLeft,
  right: ChevronRight,
  back: ArrowLeft,
  down: ChevronDown,
  up: ArrowUpRight,
  pause: Pause,
  play: Play,
  sliders: SlidersHorizontal,
  ruler: Ruler,
  eye: Eye,
  reset: RotateCcw,
  camera: Camera,
  code: Code2,
  github: Github,
  x: X,
  download: Download,
  link: Link2,
  send: Send,
  share: Share2,
  check: Check,
  activity: Activity,
  wave: Waves,
  compass: Compass,
  dna: Dna,
  target: Target,
  move: Move3d,
  upload: Upload,
  clock: Clock,
  copy: Copy,
  bulb: Lightbulb,
  embed: Code,
};
const icon = (k) => createElement(defs[k], { class: 'icon', 'aria-hidden': 'true' }).outerHTML;
document.querySelectorAll('i[data-i]').forEach((el) => (el.innerHTML = icon(el.dataset.i)));
const esc = (s) => String(s).replace(/[<>&"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let toastId;
function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => ($('toast').hidden = true), 3050);
}
const current = () => species[st.i],
  seq = (i) => String(i + 1).padStart(2, '0');
const params = new URLSearchParams(location.search);
const st = {
  i: 0,
  dive: 0,
  lab: false,
  layer: 0,
  yaw: 0.28,
  pitch: 0.12,
  freeze: false,
  sense: false,
  zoom: 1,
  solar: false,
  compare: null,
  e: habitat(species[0]),
  motion: 0,
};
const cards = [],
  pins = [],
  canvas = $('viewport'),
  dialog = $('dialog');
let engine,
  fish,
  object,
  effects,
  comparison,
  last = performance.now(),
  elapsed = 0,
  phase = 0,
  tr = null,
  readout,
  custom = 1,
  drawer = null,
  requested = 0,
  active = false;
species.forEach((s, i) => {
  const el = document.createElement('button');
  el.className = 'card';
  el.dataset.id = s.id;
  el.innerHTML =
    '<img alt="" src="./assets/' +
    s.id +
    (s.id === 'bear' ? '.png' : '.jpg') +
    '"><small>' +
    seq(i) +
    '</small><b>' +
    s.name +
    '</b><i></i>';
  el.onclick = () => (st.i === i ? enter() : select(i));
  cards.push(el);
  $('cards').append(el);
  const pin = document.createElement('button');
  pin.className = 'pin';
  pin.hidden = true;
  pin.setAttribute('aria-label', s.loc + ', ' + s.name);
  pin.innerHTML =
    '<span class="callout"><b>' +
    s.loc +
    '</b><small>' +
    s.coords.map((c, j) => Math.abs(c) + '° ' + (j ? 'WE' : 'SN')[+(c >= 0)]).join(' &nbsp; ') +
    '</small></span>';
  pin.onclick = () => (st.i === i ? enter() : select(i));
  pins.push(pin);
  $('spots').append(pin);
});
try {
  engine = makeWorld(canvas, pins);
} catch (e) {
  $('toast').hidden = false;
  $('toast').textContent = 'WebGL 2 is unavailable. Enable hardware acceleration and refresh.';
  throw e;
}
const overlay = fieldOverlay(engine.scene);
const set = (id, value) => ($(id).textContent = value);
function select(i, keep = false) {
  st.i = (i + species.length) % species.length;
  const s = current();
  closeDrawer();
  if (!keep) st.hidden = null;
  engine.focus();
  cards.forEach((el, j) => {
    el.classList.toggle('selected', j === st.i);
    el.setAttribute('aria-pressed', j === st.i);
    pins[j].classList.toggle('selected', j === st.i);
  });
  set('name', s.name);
  $('name').classList.toggle('long', s.name.length > 12);
  set('latin', s.latin);
  set('habitat', s.habitat + '   /   ' + s.type);
  set('copy', s.desc);
  set('count', seq(st.i) + ' / 05');
  $('details').innerHTML = [
    ['Length', measure(s.size)],
    ['Mass', s.weight],
    ['Class', s.type],
  ]
    .map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>')
    .join('');
  st.e = habitat(s);
  st.sense = false;
  st.compare = null;
  st.layer = 0;
  requested = 0;
  phase = 0;
  st.motion = 0;
  st.freeze = false;
  st.zoom = 1;
  st.yaw = 0.345;
  st.pitch = st.i === 2 ? 0.56 : st.i >= 3 ? 0.254 : 0.145;
  $('intro').animate(
    [
      { opacity: 0.3, marginLeft: '-12px' },
      { opacity: 1, marginLeft: '0' },
    ],
    { duration: 370 },
  );
  if (st.lab) setupLab();
  requestAnimationFrame(() =>
    cards[st.i].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }),
  );
}
function setupLab() {
  discard(object?.root);
  discard(comparison);
  discard(effects);
  comparison = null;
  effects = null;
  object = animal(st.i);
  engine.stage.add(object.root);
  effects = surroundings(engine.stage, st.i);
  set('specimen', current().name);
  set('subname', current().latin);
  $('layerButtons').innerHTML = layerNames(current())
    .map((n, i) => '<button data-layer="' + i + '">' + n + '</button>')
    .join('');
  for (const b of $('layerButtons').children) b.onclick = () => layer(+b.dataset.layer);
  layer(0);
  refreshLab();
}
function layer(index, instant = false) {
  requested = index;
  if (instant) st.layer = index;
  if (!instant || Number.isInteger(index)) $('peel').value = stops[Math.round(index)];
  Array.from($('layerButtons').children).forEach((b, j) =>
    b.classList.toggle('active', j === Math.round(index)),
  );
  $('layers').style.setProperty('--amount', index * 25 + '%');
  hint();
}
function refreshLab() {
  $('play').innerHTML = icon(st.freeze ? 'play' : 'pause');
  $('play').setAttribute('aria-label', st.freeze ? 'Play motion' : 'Pause motion');
  $('play').title = $('play').getAttribute('aria-label');
  $('sense').classList.toggle('active', st.sense);
  $('compare').classList.toggle('active', st.compare !== null);
  hint();
}
function hint() {
  set(
    'hint',
    st.sense
      ? current().focus + ' · ' + current().sense
      : st.compare !== null
        ? current().name +
          '  ' +
          measure(current().size) +
          '     /     ' +
          references[st.compare][0] +
          '  ' +
          measure(references[st.compare][1])
        : requested > 0.3
          ? teaching[st.i][Math.round(requested)]
          : 'Drag to rotate   ·   Scroll to zoom',
  );
}
function mode(inside) {
  st.lab = inside;
  document.body.classList.toggle('inside', inside);
  $('lab').classList.toggle('active', inside);
  $('atlas').classList.toggle('active', !inside);
  if (inside) setupLab();
  else {
    closeDrawer();
    st.freeze = false;
    st.layer = requested = 0;
    st.compare = null;
    st.sense = false;
    st.zoom = 1;
    st.yaw = 0.345;
    st.pitch = st.i === 2 ? 0.59 : 0.145;
    engine.focus();
  }
}
function fly(inside, then) {
  if (tr) return;
  if (st.lab === inside) {
    then?.();
    return;
  }
  document.body.classList.add('flying');
  tone(148, 0.97, 0.034);
  tone(220, 0.86, 0.019);
  tr = {
    inside,
    start: performance.now(),
    then,
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 1940,
  };
}
function enter() {
  fly(true);
}
function leave() {
  fly(false);
}
function transition(now) {
  if (!tr) return;
  const f = clamp((now - tr.start) / tr.duration),
    v = tr.inside ? f : 1 - f;
  const u = clamp((v - 0.02) / 0.48);
  if (st.lab !== v >= 0.5) mode(v >= 0.5);
  st.dive = v < 0.5 ? u * u : 1 - (2 - 2 * v) ** 3;
  st.cloud = clamp(1.12 - Math.abs(v - 0.48) * 3.4);
  $('flight').style.opacity = clamp(1.19 - Math.abs(v - 0.5) * 7.18);
  if (f > 0.77) document.body.classList.remove('flying');
  if (f >= 1) {
    const fn = tr.then;
    tr = null;
    fn?.();
  }
}
on('lab', enter);
on('atlas', leave);
on('dive', enter);
on('back', leave);
on('brand', () => (st.lab ? leave() : select(0)));
on('north', () => engine.focus());
on('next', () => select(st.i + 1));
on('prev', () => select(st.i - 1));
on('sun', () => {
  st.solar = !st.solar;
  $('sun').classList.toggle('active', st.solar);
  toast(
    st.solar ? 'Live solar angle · ' + new Date().toISOString().slice(11, 16) + ' UTC' : 'Cinematic sunlight',
  );
});
on('play', () => {
  st.freeze = !st.freeze;
  refreshLab();
});
on('reset', () => {
  st.zoom = 1;
  st.yaw = 0.345;
  st.pitch = st.i === 2 ? 0.56 : 0.145;
  toast('Camera reset');
});
$('peel').oninput = (e) => layer(unitToLayer(+e.target.value), true);
$('peel').onchange = (e) => layer(Math.round(unitToLayer(+e.target.value)));
const pointers = new Map();
let dist = 0;
const pinch = () => {
  const [p, q] = pointers.values();
  return Math.hypot(q.x - p.x, q.y - p.y);
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  if (pointers.size === 2) dist = pinch();
};
canvas.onpointerup = canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
canvas.onpointermove = (e) => {
  const old = pointers.get(e.pointerId);
  if (!old || tr) return;
  pointers.set(e.pointerId, e);
  if (pointers.size === 2) {
    const d = pinch();
    if (st.lab) st.zoom = clamp((st.zoom * d) / Math.max(1, dist), 0.45, 4);
    else if (d > dist + 25) enter();
    if (st.lab) dist = d;
    return;
  }
  const x = e.x - old.x,
    y = e.y - old.y;
  if (!st.lab) engine.pan(x, y);
  else {
    st.yaw += x * 0.009;
    st.pitch = clamp(st.pitch + y * 0.009, -1.52, 1.52);
  }
};
window.addEventListener(
  'wheel',
  (e) => {
    if ($('studio') || dialog.open || tr || e.target.closest?.('#drawers,#cards')) return;
    if (!st.lab && Math.abs(e.deltaY) > 1 && !document.body.classList.contains('challenge')) enter();
    else if (st.lab) st.zoom = clamp(st.zoom * Math.exp(-e.deltaY * 0.0016), 0.45, 4);
  },
  { passive: true },
);
function pulseFrame() {
  const c = $('ecg'),
    g = c.getContext('2d'),
    w = c.width,
    h = c.height;
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#61f5d1';
  g.lineWidth = 2.4;
  g.beginPath();
  for (let x = 0; x <= w; x++) {
    const a = ((x / w) * 2 - (phase % 1) + 2) % 1;
    const spike = (n, d) => Math.exp(-((a - n) ** 2) / d);
    const y = readout.bpm
      ? spike(0.28, 0.0018) * 4 -
        spike(0.449, 0.00054) * 9 +
        spike(0.49, 0.00048) * 28 -
        spike(0.535, 0.00056) * 15 +
        spike(0.699, 0.0035) * 6
      : 0;
    g.lineTo(x, h * 0.53 - y);
  }
  g.stroke();
}
function stats() {
  const s = current(),
    v = readout;
  $('pulse').innerHTML = v.bpm ? icon('activity') + ' ' + v.bpm + ' <small>BPM</small>' : 'No heart';
  $('ecg').hidden = !v.bpm;
  $('vitals').innerHTML = [
    ['Speed', s.id === 'bear' ? (v.speed * 1000).toFixed(2) + ' mm/s' : v.speed.toFixed(1) + ' m/s'],
    [
      'Energy',
      v.watts === null
        ? 'N/A'
        : v.watts > 1000
          ? (v.watts / 1000).toFixed(1) + ' kW'
          : +v.watts.toPrecision(2) + ' W',
    ],
    ['Condition', v.condition + '%'],
  ]
    .map(([k, r]) => '<span>' + k + '<b>' + r + '</b></span>')
    .join('');
}
function loop(now) {
  if ($('studio')) {
    last = now;
    requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min(0.085, (now - last) * 0.001);
  last = now;
  if (!st.freeze) elapsed += dt;
  transition(now);
  readout = simulate(current(), st.e, elapsed, custom);
  if (!st.freeze) {
    phase += (dt * (readout.bpm || 0)) / 60;
    st.motion += dt * custom * clamp(1 - readout.stress * 0.55, 0.19, 1);
  }
  if (st.lab) {
    const beat =
      Math.exp(-Math.pow(((phase % 1) - 0.09) / 0.065, 2)) +
      0.46 * Math.exp(-Math.pow(((phase % 1) - 0.24) / 0.064, 2));
    st.layer += (requested - st.layer) * (1 - Math.exp(-dt * 19));
    if (Math.abs(st.layer - requested) < 0.008) st.layer = requested;
    object.update(st, beat);
    effects.userData.update(st);
    if (!st.freeze) pulseFrame();
    if (!active || now - active > 240) {
      stats();
      active = now;
    }
  }
  overlay(st.lab && st.sense ? (st.i === 0 ? 1 : st.i === 2 ? 2 : st.i === 1 ? 3 : 0) : 0, st.motion);
  engine.draw(st, dt);
  if (st.lab) projectNotes();
  requestAnimationFrame(loop);
}
function closeDrawer() {
  drawer = null;
  $('drawers').hidden = true;
  $('env').classList.remove('active');
}
select(
  Math.max(
    0,
    species.findIndex((s) => s.id === params.get('species')),
  ),
);
if (params.has('view')) {
  mode(true);
  st.dive = 1;
  layer(clamp(+params.get('layer') || 0, 0, 4), true);
}
requestAnimationFrame(loop);

let panelTimer, recorder, anim;
const panel = $('panel');
function modal(kicker, title, body) {
  clearInterval(panelTimer);
  set('section', kicker);
  set('title', title);
  panel.innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
on('close', () => dialog.close());
dialog.onclose = () => {
  clearInterval(panelTimer);
  cancelAnimationFrame(anim);
  if (recorder?.state === 'recording') recorder.stop();
};
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close();
};
const row = (id, ic, name, desc) =>
  '<button class="row" id="' +
  id +
  '">' +
  icon(ic) +
  '<span><strong>' +
  name +
  '</strong><small>' +
  desc +
  '</small></span>' +
  icon('right') +
  '</button>';
function drawerBox(kind, title, html) {
  drawer = kind;
  $('drawers').hidden = false;
  $('drawers').innerHTML =
    '<div class="line"><b>' +
    title +
    '</b><button class="circle" id="shut" aria-label="Close settings">' +
    icon('x') +
    '</button></div>' +
    html;
  on('shut', closeDrawer);
  $('env').classList.toggle('active', kind === 'env');
}
const drawerRef = () => drawer,
  customRef = () => custom,
  elapsedRef = () => elapsed;
const { envPanel } = WhatIfEnvironmentLab({
  drawerRef,
  closeDrawer,
  current,
  drawerBox,
  st,
  simulate,
  elapsedRef,
  customRef,
  set,
  $,
  on,
  habitat,
});
function applyComparison(index) {
  discard(comparison);
  comparison = null;
  st.compare = index;
  object.root.scale.setScalar(1);
  object.root.position.y = 0;
  if (index !== null) {
    st.sense = false;
    st.pitch = st.yaw = 0;
    st.zoom = 1;
    const size = current().size,
      other = references[index][1],
      basis = Math.max(size, other);
    comparison = index === 3 ? scaleTree() : reference(index);
    object.root.scale.setScalar(size / basis);
    object.root.position.y = 1.18;
    comparison.scale.setScalar(other / basis);
    comparison.position.y = -1.42;
    engine.stage.add(comparison);
    const grid = createScaleGrid(basis);
    grid.scale.setScalar(basis / other);
    comparison.add(grid);
  }
  refreshLab();
}
function arena() {
  if (drawer === 'compare') {
    closeDrawer();
    return;
  }
  if (st.compare === null) applyComparison(0);
  drawerBox(
    'compare',
    'True scale · ' + measure(current().size),
    '<div class="choices">' +
      references.map(([n], i) => '<button id="ref' + i + '">' + n + '</button>').join('') +
      '</div><div class="line"><span class="caption" id="ratio"></span><button class="bare" id="leaveArena">Exit comparison</button></div>',
  );
  function describe() {
    const a = current().size,
      b = references[st.compare][1],
      ratio = Math.max(a, b) / Math.min(a, b);
    set(
      'ratio',
      (a >= b ? current().name : references[st.compare][0]) +
        ' is ' +
        Number(ratio.toPrecision(3)).toLocaleString('en-US') +
        '× as long.' +
        (ratio > 250 ? ' Smaller model may be subpixel.' : ''),
    );
    references.forEach((_, j) => $('ref' + j).classList.toggle('active', j === st.compare));
  }
  describe();
  references.forEach((_, i) =>
    on('ref' + i, () => {
      applyComparison(i);
      describe();
    }),
  );
  on('leaveArena', () => {
    applyComparison(null);
    closeDrawer();
  });
}
on('compare', arena);
on('sense', () => {
  closeDrawer();
  if (st.compare !== null) applyComparison(null);
  st.sense = !st.sense;
  if (st.sense) {
    st.zoom = 1;
    st.pitch = st.i === 2 ? 0.51 : 0.17;
    st.yaw = 0.2;
    layer(0);
  }
  refreshLab();
});
function notes() {
  const s = current();
  modal(
    'Field guide  /  ' + seq(st.i),
    s.name,
    '<img class="heroImg" alt="' +
      s.name +
      '" src="' +
      cards[st.i].querySelector('img').getAttribute('src') +
      '">' +
      '<details class="moreSense"><summary>How it senses the world</summary><p>' +
      s.sense +
      '</p></details><div class="line"><a href="credits.html" target="_blank">Sources and credits ' +
      icon('up') +
      '</a><button class="primary" id="start">' +
      icon('box') +
      ' Open Bio Lab</button></div>',
  );
  panel.querySelector('img').after(guide(s.id));
  on('start', () => {
    dialog.close();
    enter();
  });
}
window.openFieldGuide = (id) => {
  modal('Worlds  /  Field guide', pages[id].name, '');
  panel.append(guide(id));
};
on('info', notes);
const { command } = SpatialCommandPalette({
  worlds,
  icon,
  modal,
  esc,
  $,
  search,
  panel,
  measure,
  cards,
  species,
  dialog,
  st,
  select,
  on,
});
let sound;
function tone(hz, duration, vol, mode = 'sine') {
  if (!sound) return;
  const node = sound.createOscillator(),
    gain = sound.createGain(),
    t = sound.currentTime;
  node.type = mode;
  node.frequency.value = hz;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  node.connect(gain).connect(sound.destination);
  node.start();
  node.stop(t + duration + 0.01);
}
on('sound', () => {
  if (sound) {
    sound.close();
    sound = null;
    $('sound').innerHTML = icon('mute');
    return;
  }
  sound = new AudioContext();
  for (const [hz, vol] of [
    [55, 0.043],
    [82.41, 0.025],
    [110.12, 0.019],
    [164.815, 0.009],
  ]) {
    const osc = sound.createOscillator(),
      gain = sound.createGain();
    osc.frequency.value = hz;
    gain.gain.value = vol;
    osc.connect(gain).connect(sound.destination);
    osc.start();
  }
  $('sound').innerHTML = icon('audio');
  tone(440, 0.46, 0.045);
});
document.addEventListener('click', (e) => {
  if (e.target.closest('button') && sound) tone(520, 0.135, 0.014);
});
let idleTimer;
function revealControls() {
  clearTimeout(idleTimer);
  document.body.classList.remove('immersive');
  if (document.fullscreenElement || document.body.classList.contains('screenFallback')) {
    idleTimer = setTimeout(() => {
      if (!dialog.open && !document.body.classList.contains('challenge'))
        document.body.classList.add('immersive');
    }, 2600);
  }
}
for (const event of [
  'pointermove',
  'pointerdown',
  'pointerup',
  'wheel',
  'keydown',
  'focusin',
  'fullscreenchange',
])
  document.addEventListener(event, revealControls, { passive: true, capture: true });
dialog.addEventListener('close', revealControls);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.body.classList.remove('screenFallback');
    revealControls();
  }
});
on('expand', async () => {
  if (document.body.classList.contains('screenFallback')) {
    document.body.classList.remove('screenFallback');
    revealControls();
    return;
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    document.body.classList.add('screenFallback');
    revealControls();
    toast('Focus view / tap to show controls');
  }
});
document.onfullscreenchange = () =>
  ($('expand').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand'));
function more() {
  modal(
    'OmniSphere  /  waskel_ji',
    'Explorer tools',
    row('screenMode', 'expand', 'Fullscreen', 'Hide controls after 2.6 seconds of inactivity') +
      row('about', 'book', 'Field notes', 'Biology, data and photo credits') +
      row(
        'movie',
        'play',
        'Documentary director',
        'Open this animal in a moving camera study with spatial audio',
      ) +
      row('openClass', 'class', 'Classroom', 'Create an identification or food-web challenge') +
      row('openDev', 'code', 'Developer tools', 'Live telemetry and WebAssembly modules') +
      row('openHelp', 'compass', 'Navigation', 'Shortcuts and offline access') +
      '<div class="line"><a href="credits.html" target="_blank">Sources & licenses ' +
      icon('up') +
      '</a><a href="https://github.com/rahulwaskale99/omnisphere" target="_blank" rel="noopener">' +
      icon('github') +
      ' GitHub</a></div>',
  );
  on('screenMode', () => {
    dialog.close();
    $('expand').click();
  });
  on('movie', () => {
    dialog.close();
    worlds(current().id);
  });
  on('about', notes);
  on('openClass', classroom);
  on('openDev', developer);
  on('openHelp', () =>
    modal(
      'Controls',
      'How to explore',
      '<p>Drag the globe to orbit. Scroll, pinch out or press Enter to visit the selected species. In Bio Lab, drag to rotate, and scroll or pinch to zoom.</p><p>Use ← and → to change species. Press 1–5 for anatomy layers, Space to pause, Esc to step back, and Ctrl or ⌘ + K to search.</p><p>After the first successful load and offline cache installation you can reopen this site without a connection. The sun control switches between cinematic lighting and an approximate live solar angle.</p>',
    ),
  );
}
on('signature', more);
on('more', more);
const base = location.href.split(/[?#]/)[0];
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const e = document.createElement('textarea');
    e.value = text;
    (dialog.open ? panel : document.body).append(e);
    e.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    if (ok) e.remove();
    return ok;
  }
}
function copyHandler(id, text) {
  on(id, async () => set(id, (await copy(text)) ? 'Copied!' : 'Copy selection'));
}
const { lesson, classroom } = ClassroomMysteryMode({
  panel,
  species,
  current,
  modal,
  icon,
  on,
  $,
  base,
  esc,
  copyHandler,
  params,
  select,
  mode,
  st,
  set,
});
window.addEventListener('keydown', (e) => {
  if (
    $('studio') ||
    dialog.open ||
    document.body.classList.contains('challenge') ||
    (e.target.matches('input,select,textarea') && e.code !== 'Escape')
  )
    return;
  if (e.code === 'KeyK' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    command();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || tr) return;
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    select(st.i + (e.code === 'ArrowLeft' ? -1 : 1));
  }
  if (e.code === 'Enter' && !st.lab && e.target === document.body) enter();
  if (e.code === 'Space' && st.lab) {
    e.preventDefault();
    $('play').click();
  }
  if (st.lab && /^Digit[12345]$/.test(e.code)) layer(+e.key - 1);
  if (e.code === 'Escape') {
    if (drawer) closeDrawer();
    else if (st.lab) leave();
    else select(st.i);
  }
});

let worker = null,
  timeout,
  busy = false,
  ws,
  pluginName = '';
const round = (n) => (n === null ? null : Number(n.toPrecision(5)));
function snapshot() {
  return {
    type: 'omnisphere.v1',
    simulated: true,
    seconds: round(elapsed),
    paused: st.freeze,
    selected: current().id,
    layer: layerNames(current())[Math.round(st.layer)],
    species: species.map((s) => {
      const selected = current() === s,
        e = selected ? { ...st.e } : habitat(s);
      const data = simulate(s, e, elapsed, selected ? custom : 1);
      return {
        id: s.id,
        environment: e,
        bpm: data.bpm,
        speedMps: round(data.speed),
        powerW: round(data.watts),
        condition: data.condition,
        liftIndex: data.lift,
      };
    }),
  };
}
const events = new EventTarget();
window.OmniSphere = Object.freeze({
  connect(endpoint, receive) {
    const socket = new WebSocket(endpoint);
    socket.onmessage = (event) => {
      const telemetry = JSON.parse(event.data);
      receive(telemetry);
      window.dispatchEvent(new CustomEvent('atlas-state', { detail: { telemetry } }));
    };
    return () => socket.close();
  },
  snapshot,
  subscribe(fn) {
    const cb = (e) => fn(e.detail);
    events.addEventListener('tick', cb);
    return () => events.removeEventListener('tick', cb);
  },
});
function unload() {
  if (worker) worker.terminate();
  clearTimeout(timeout);
  busy = false;
  custom = 1;
  worker = null;
  pluginName = '';
}
function cartridgeError(e) {
  unload();
  if ($('moduleText')) set('moduleText', 'Module stopped · ' + e);
  else toast('Module stopped · ' + e);
}
function runTick(bytes) {
  if (!worker || busy) return;
  busy = true;
  timeout = setTimeout(() => cartridgeError('Computation timed out.'), bytes ? 3000 : 800);
  worker.postMessage({ t: elapsed, temp: st.e.temperature, oxygen: st.e.oxygen, bytes });
}
async function loadCartridge(name, bytes) {
  if (bytes.byteLength > 4194304) {
    cartridgeError('Keep the file below 4 MB.');
    return;
  }
  unload();
  try {
    worker = cartridgeWorker(bytes);
  } catch (e) {
    cartridgeError(e.message);
    return;
  }
  worker.onmessage = (e) => {
    clearTimeout(timeout);
    busy = false;
    if (e.data.error) {
      cartridgeError(e.data.error);
      return;
    }
    pluginName = name;
    custom = e.data.v;
  };
  worker.onerror = (e) => cartridgeError(e.message || 'Worker failed');
  runTick(bytes);
}
function liveSocket() {
  if (ws && ws.readyState < 2) {
    ws.close();
    return;
  }
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/live');
  ws.onerror = () => {
    if ($('socket')) set('socket', 'Relay unavailable');
  };
}
setInterval(() => {
  if (document.hidden) return;
  if (worker && !st.freeze) runTick();
  const data = snapshot();
  if (!document.getElementById('studio'))
    window.dispatchEvent(
      new CustomEvent('atlas-state', {
        detail: {
          active: current().id,
          tier: tr ? 'BIOME' : st.lab ? 'SPECIMEN' : 'COSMIC',
          peel: stops[Math.round(st.layer)],
          sense: st.sense ? current().focus : 'normal',
          comparison: st.compare,
          environment: { ...st.e },
          telemetry: data,
        },
      }),
    );
  events.dispatchEvent(new CustomEvent('tick', { detail: data }));
  if (ws?.readyState === 1 && ws.bufferedAmount < 16384) ws.send(JSON.stringify(data));
}, 200);
function developer() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  modal(
    'Developer tools  /  5 Hz',
    'Live Bio-API',
    '<p>Read all five simulated animals in the console with <code>OmniSphere.snapshot()</code>. The selected species uses your current controls.</p><pre id="json"></pre><div class="line"><button class="secondary" id="saveData">' +
      icon('download') +
      'JSON</button>' +
      (local
        ? '<button class="secondary" id="socket">Start WebSocket</button>'
        : '<a target="_blank" href="https://github.com/rahulwaskale99/omnisphere#bio-api">Local WebSocket setup</a>') +
      '</div><h3>WebAssembly cartridge</h3><p class="caption">Change movement speed with your own tick(seconds, temperature, oxygen) function. Load trusted modules only. Runs locally in a worker without imports.</p><div class="line"><button class="secondary" id="example">Load surge example</button><button class="secondary" id="boids">Rust boids</button><button class="bare" id="unload">Unload</button></div><input type="file" id="plugin" aria-label="Load WebAssembly cartridge" accept=".wasm"><span id="moduleText" class="caption">Default motion</span>',
  );
  const update = () => {
    set('json', JSON.stringify(snapshot().species[st.i], null, 2));
    if (pluginName) set('moduleText', pluginName + ' · ' + custom.toFixed(2) + '× movement');
    if (local && $('socket').textContent !== 'Relay unavailable')
      set('socket', ws?.readyState === 1 ? 'Stop WebSocket' : 'Start WebSocket');
  };
  panelTimer = setInterval(update, 200);
  update();
  $('plugin').onchange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 4194304) return cartridgeError('Maximum size is 4 MB');
      await loadCartridge(file.name, await file.arrayBuffer());
    }
  };
  on('example', async () => {
    try {
      await loadCartridge('Surge', await (await fetch('modules/surge.wasm')).arrayBuffer());
    } catch {
      cartridgeError('Module unavailable.');
    }
  });
  on('boids', async () => loadCartridge('Rust boids', await (await fetch('modules/boids.wasm')).arrayBuffer()));
  on('unload', () => {
    unload();
    set('moduleText', 'Default motion');
  });
  if (local) on('socket', liveSocket);
  on('saveData', () =>
    saveFile('omnisphere.json', new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' })),
  );
}
on('meters', developer);
on('dev', developer);
function saveFile(name, blob) {
  const el = document.createElement('a');
  el.href = URL.createObjectURL(blob);
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 20000);
}
const requestedRef = () => requested,
  frameRef = (x) => (anim = x),
  recRef = (x) => (recorder = x);
const { sceneLink, share } = HoloCardExporter({
  dialog,
  base,
  st,
  current,
  requestedRef,
  layerNames,
  clamp,
  params,
  lesson,
  applyComparison,
  refreshLab,
  canvas,
  seq,
  measure,
  closeDrawer,
  modal,
  icon,
  esc,
  $,
  on,
  saveFile,
  copyHandler,
  frameRef,
  recRef,
});
const labelNotes = [
  ['Muscle fibers', [-1.42, 0, 0.29], 'Individual bundles work together to move the body.'],
  ['Spinal column', [-0.84, 0.34, 0], 'The spine supports the body and protects the spinal cord.'],
  ['Heart', [-1.69, -0.19, 0.37], 'The red glow follows the simulated pulse in the top corner.'],
  ['Brain', [-3.61, 0.3, 0], 'Signals arrive from sensory pathways and guide movement.'],
];
const probe = $('hotspots');
function projectNotes() {
  const j = Math.round(st.layer);
  probe.hidden =
    st.compare !== null ||
    st.sense ||
    j === 0 ||
    Math.abs(j - st.layer) > 0.06 ||
    st.zoom > 1.7 ||
    !!drawer ||
    (st.i === 2 && innerWidth < 450);
  if (probe.hidden) return;
  let [title, pos, summary] = labelNotes[j - 1];
  if (st.i >= 3 && j === 2) {
    title = st.i === 3 ? 'Exoskeleton' : 'Cuticle';
    pos = [1.6, 1.12, 0.22];
    summary = teaching[st.i][2];
  }
  if (j === 3 && st.i > 2) {
    title = st.i === 3 ? 'Dorsal vessel' : 'Gut';
    pos = st.i === 3 ? [1.9, 0.65, 0.04] : [0.52, -0.04, 0.17];
    summary = teaching[st.i][3];
  }
  if (j === 1 && st.i === 2) title = 'Flight muscles';
  const p = object.project(pos, engine.camera),
    x = (p.x + 1) * innerWidth * 0.5,
    y = (1 - p.y) * innerHeight * 0.5;
  if (x < 26 || x > innerWidth - 26 || y < 105 || y > innerHeight - 157) {
    probe.hidden = true;
    return;
  }
  probe.style.left = x + 'px';
  probe.style.top = y + 'px';
  probe.classList.toggle('flip', x > innerWidth * 0.6);
  if (probe.dataset.key !== st.i + title) {
    probe.dataset.key = st.i + title;
    probe.innerHTML = '<button class="probe"><span>' + title + '</span>' + icon('up') + '</button>';
    probe.querySelector('button').onclick = () =>
      modal(
        'Anatomy  /  ' + current().name,
        title,
        '<p>' +
          summary +
          '</p>' +
          (summary === teaching[st.i][j] ? '' : '<p>' + teaching[st.i][j] + '</p>') +
          '<p class="caption">Simplified spatial model. Labels follow approximate anatomical landmarks.</p>',
      );
  }
}

function worlds(id = 'jelly') {
  if (window.launchWorlds) return window.launchWorlds(id);
  const script = document.createElement('script');
  script.src = './worlds.js';
  script.onload = () => window.launchWorlds(id);
  script.onerror = () => toast('Could not load Worlds');
  document.head.append(script);
}
const openCollection = collections({ modal, panel, dialog, worlds });
window.openCollection = openCollection;
on('library', () => openCollection('book'));
on('worlds', () => worlds());
const world = params.get('world');
if (Object.hasOwn(pages, world)) worlds(world);

if (params.has('book')) openCollection('book', params.get('book'));
else if (params.has('country')) openCollection('country', params.get('country').toUpperCase());
else if (params.has('fossil')) openCollection('fossil', params.get('fossil'));
