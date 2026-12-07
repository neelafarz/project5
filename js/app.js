// App shell: screen switching, the selection screen, scores, and the shared disclaimer.
// Each mode is data for an engine; this file never contains procedure content.

import { ProcedureView } from './procedureView.js';
import { SortView } from './sortView.js';
import { getVolume, setVolume, setMusic, startMusic, pauseMusic, play } from './sound.js';

// Engines the shell can start, each with the screen it draws into.
// A mode whose engine is missing here reads "coming soon".
const ENGINES = {
  procedure: { View: ProcedureView, screen: 'game' },
  sort: { View: SortView, screen: 'sort' },
};

const STARS = 5;
const POINTS_PER_STAR = 100 / STARS; // provisional: 20% per star

const $ = (selector, root = document) => root.querySelector(selector);
const screens = Object.fromEntries(
  [...document.querySelectorAll('[data-screen]')].map((el) => [el.dataset.screen, el]),
);

let app = null; // contents of data/app.json
let current = null; // the mode being played: { mode, data }
let view = null; // the running engine view

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  if (name === 'selection') updateOverall();
}

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-cache' }); // revalidate: a cached copy must never be stale
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

// Fetches every image a mode uses (any "image" or "backdrop" field in its data, plus the shared cast) ahead of time,
// so tools, bins and patients appear instantly instead of loading the first time they are shown.
const preloaded = []; // kept so the browser does not drop the downloaded images
function preloadImages(node) {
  if (Array.isArray(node)) node.forEach(preloadImages);
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if ((key === 'image' || key === 'backdrop') && typeof value === 'string') {
        const img = new Image();
        img.src = value;
        preloaded.push(img);
      } else preloadImages(value);
    }
  }
}

// ---- Saved best scores (localStorage). The game works if storage is blocked. ----
const bestKey = (modeId) => `going-chairside:best:${modeId}`;
function readBest(modeId) {
  try {
    const value = localStorage.getItem(bestKey(modeId));
    return value === null ? null : Number(value);
  } catch { return null; }
}
function saveBest(modeId, score) {
  try {
    const best = readBest(modeId);
    if (best === null || score > best) localStorage.setItem(bestKey(modeId), String(score));
  } catch { /* storage unavailable: ignore */ }
}

// Provisional rule: the average of the best score in each mode played so far.
function updateOverall() {
  const bests = app.modes.map((m) => readBest(m.id)).filter((b) => b !== null);
  const average = bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length) : null;
  $('[data-slot="overall"]').textContent = average === null ? '--' : `${average}%`;
}

// ---- Screens ----
function fillSharedText() {
  document.querySelectorAll('[data-text]').forEach((el) => { el.textContent = app[el.dataset.text]; });
}

const isPlayable = (mode) => mode.built && ENGINES[mode.engine];

// Settings sliders: each <input data-volume="sfx|music"> shows and sets that volume.
function buildVolumeSliders() {
  for (const input of document.querySelectorAll('[data-volume]')) {
    const kind = input.dataset.volume;
    input.value = Math.round(getVolume(kind) * 100);
    input.addEventListener('input', () => setVolume(kind, input.value / 100));
    // Let go of the effects slider and hear a sample at the new level.
    if (kind === 'sfx') input.addEventListener('change', () => play('correct'));
  }
}

// Fills a <ul data-slot="..."> with one line of text per list item.
function fillTextList(slot, texts = []) {
  $(`[data-slot="${slot}"]`).replaceChildren(...texts.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

// The Credits and Future developments lists at the bottom of Settings.
function buildCredits() {
  fillTextList('credits', app.credits);
  fillTextList('future', app.futureDevelopments);
}

function buildSelection() {
  const holder = $('[data-slot="modes"]');
  holder.replaceChildren();
  for (const mode of app.modes) {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.textContent = isPlayable(mode) ? mode.title : `${mode.title} (coming soon)`;
    tile.disabled = !isPlayable(mode);
    tile.addEventListener('click', () => openIntro(mode));
    holder.append(tile);
  }
}

// Provisional: the Procedures button is the study guide. Each mode with a data file shows its background text
// (the optional "guide" block in its data file) around content drawn from the game data itself.
const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const paragraphs = (texts = []) => texts.map((text) => el('p', text));
const listOf = (tag, texts) => {
  const list = el(tag);
  list.append(...texts.map((text) => el('li', text)));
  return list;
};

// A procedure: what it is, what comes before, the steps in order, what comes after.
function procedureGuide(data) {
  const guide = data.guide ?? {};
  const label = (id) => data.tray.find((t) => t.id === id).label;
  const steps = data.steps.map((step) => (step.pick ? label(step.pick) : step.result.message));
  return [...paragraphs(guide.about), ...paragraphs(guide.before),
    ...(guide.stepsIntro ? [el('p', guide.stepsIntro)] : []), listOf('ol', steps), ...paragraphs(guide.after)];
}

// A sort mode: what it is, which tools go in each bin and why, then the technique points.
function sortGuide(data) {
  const guide = data.guide ?? {};
  const parts = [...paragraphs(guide.about)];
  for (const bin of data.bins) {
    parts.push(el('h4', bin.label), ...paragraphs([guide.binNotes?.[bin.id]].filter(Boolean)),
      listOf('ul', data.items.filter((item) => item.bin === bin.id).map((item) => item.label)));
  }
  if (guide.technique) parts.push(el('h4', guide.technique.heading), listOf('ul', guide.technique.points));
  return parts;
}

// Further reading: a short note, then links to trusted sources (opened in a new tab).
function sourcesList(sources) {
  if (!sources) return [];
  const list = el('ul');
  for (const { title, url } of sources.links) {
    const link = el('a', title);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const item = el('li');
    item.append(link);
    list.append(item);
  }
  return [el('h4', 'Sources'), el('p', sources.note), list];
}

// Shows one mode's guide at a time: the chosen tab is highlighted and only its panel is visible.
function selectGuideTab(index) {
  $('[data-slot="guide-tabs"]').querySelectorAll('[role="tab"]').forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
  });
  $('[data-slot="guide"]').querySelectorAll('.guide-panel').forEach((panel, i) => { panel.hidden = i !== index; });
}

async function buildGuide() {
  const holder = $('[data-slot="guide"]');
  const tabs = $('[data-slot="guide-tabs"]');
  holder.replaceChildren();
  tabs.replaceChildren();
  const builders = { procedure: procedureGuide, sort: sortGuide };
  // A mode with a data file shows its guide even before it is playable, so the steps can be read while the art is made.
  const modes = app.modes.filter((m) => m.data);
  for (const [index, mode] of modes.entries()) {
    const data = await loadJson(mode.data);
    const panel = el('section');
    panel.className = 'guide-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.append(el('h3', mode.title), ...builders[mode.engine](data), ...sourcesList(data.guide?.sources));
    holder.append(panel);
    const tab = el('button', mode.title);
    tab.className = 'tab';
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => selectGuideTab(index));
    tabs.append(tab);
  }
  selectGuideTab(0);
}

// The Tools screen: one card per tool with its picture, name and what it is used for (data/tools.json).
async function buildTools() {
  const holder = $('[data-slot="tools"]');
  let tools;
  try {
    ({ tools } = await loadJson('data/tools.json'));
  } catch {
    // Say so, instead of leaving an empty screen the player cannot explain.
    holder.replaceChildren(el('p', 'The tool list could not load. Check your connection, then refresh the page.'));
    return;
  }
  holder.replaceChildren(...tools.map((tool) => {
    const card = el('article');
    card.className = 'tool-card';
    const img = document.createElement('img');
    img.src = tool.image;
    img.alt = '';
    img.onerror = () => img.remove(); // no picture yet: the name and use still show
    const text = el('div');
    text.append(el('h3', tool.label), el('p', tool.use));
    card.append(img, text);
    return card;
  }));
}

async function openIntro(mode) {
  const data = await loadJson(mode.data);
  current = { mode, data };
  document.querySelectorAll('[data-slot="mode-title"]').forEach((el) => { el.textContent = mode.title; });
  $('[data-slot="instructions"]', screens.intro).textContent = data.instructions ?? '';
  $('[data-slot="intro-note"]', screens.intro).textContent = data.note ?? '';
  show('intro');
}

function beginGame() {
  const { mode, data } = current;
  const { View, screen } = ENGINES[mode.engine];
  view = new View(screens[screen], data, finishGame, app.cast);
  show(screen);
  view.start();
}

// Pausing the game pauses the music; resuming brings it back.
function pauseGame() {
  if (view?.pause()) pauseMusic();
}
function resumeGame() {
  view?.resume();
  startMusic();
}

function leaveGame() {
  view?.destroy();
  view = null;
  show('selection');
}

// `info` is optional: { detail, note } from engines that have more to say (the sort).
function finishGame(score, info = {}) {
  saveBest(current.mode.id, score);
  const end = screens.end;
  $('[data-slot="score"]', end).textContent = score;
  $('[data-slot="detail"]', end).textContent = info.detail ?? '';
  $('[data-slot="end-note"]', end).textContent = info.note ?? '';
  $('[data-slot="best"]', end).textContent = readBest(current.mode.id) ?? score;
  const earned = Math.floor(score / POINTS_PER_STAR);
  $('[data-slot="stars"]', end).replaceChildren(...Array.from({ length: STARS }, (_, i) => {
    const star = document.createElement('span');
    star.className = i < earned ? 'star filled' : 'star';
    star.textContent = '★';
    return star;
  }));
  view = null;
  show('end');
}

// ---- Buttons, wired by data-* so a redesigned screen only needs the same attributes ----
const actions = {
  'begin-game': beginGame,
  again: () => show('intro'), // the disclaimer screen comes before every game
  back: leaveGame,
  pause: pauseGame,
  resume: resumeGame,
};
document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-goto], [data-action]');
  if (!target) return;
  if (target.dataset.goto) show(target.dataset.goto);
  else actions[target.dataset.action]?.();
});

async function init() {
  app = await loadJson('data/app.json');
  fillSharedText();
  buildSelection();
  buildCredits();
  buildVolumeSliders();
  setMusic(app.music);
  buildGuide().catch(() => {}); // the guide is optional; the game does not depend on it
  buildTools().catch(() => {}); // so is the tool list
  show('opening');
  preloadImages(app.cast);
  for (const mode of app.modes.filter(isPlayable)) loadJson(mode.data).then(preloadImages).catch(() => {});
}
// A hidden tab stops animation frames but not the clock, so pause the round when the player leaves
// the tab; otherwise the countdown would run out unseen.
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
init();
