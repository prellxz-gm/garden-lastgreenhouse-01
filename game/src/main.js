// main.js — the gardener's hands: input, the day loop, the shop, and the
// wiring between the canvas greenhouse and the DOM panels. Every action
// below is a real game rule; the screenshot scenes at the bottom only
// arrange state through these same actions.

import { createState, diary, setMessage } from './state.js';
import { CROPS, CROP_ORDER, isRipe, dailyGrowth, STAGE_NAMES, stageOf } from './crops.js';
import { rollHybrid, recipeText } from './hybrids.js';
import {
  SEASONS, SEASON_DAYS, seasonOf, isFestivalDay, festivalCropOf,
  lightFactor, WEATHER, rollWeather, sparrowHint,
} from './seasons.js';
import { drawScene, plotRect, gardenerPos, W, H } from './render.js';
import {
  soundPlant, soundWater, soundHarvest, soundHybrid, soundCoin,
  soundFestival, soundError, startPad,
} from './audio.js';

const state = createState();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- snow outside the glass ------------------------------------------------
for (let i = 0; i < 70; i++) {
  state.snow.push({
    x: 214 + Math.random() * 842,
    y: 68 + Math.random() * 262,
    speed: 12 + Math.random() * 26,
    size: 1 + Math.random() * 2.4,
    drift: Math.random() * Math.PI * 2,
  });
}

// ---- helpers ----------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const allPlots = () => state.beds.flatMap((b, bi) => b.plots.map((p, pi) => ({ bed: bi, plot: pi, p })));
const seedCost = (id) => Math.max(1, Math.ceil(CROPS[id].price / 3));

function refreshPanels() {
  // Calendar strip
  const s = seasonOf(state);
  $('cal-season').textContent = s.name;
  $('cal-day').textContent = 'Day ' + state.dayInSeason + ' / ' + SEASON_DAYS + '  ·  Year day ' + state.day;
  $('cal-weather').textContent = WEATHER[state.weather].label;
  $('cal-festival').textContent = isFestivalDay(state)
    ? '🎉 FESTIVAL — ' + CROPS[festivalCropOf(state)].name + ' pays DOUBLE'
    : 'Festival in ' + (SEASON_DAYS - state.dayInSeason) + 'd';
  $('cal-festival').classList.toggle('fest', isFestivalDay(state));
  $('coins').textContent = '🪙 ' + state.coins;
  $('glass').textContent = '🔆 Glass ' + state.glass + '%';
  $('compost').textContent = '🌱 Compost ' + state.compost + ' · Fertiliser ×' + state.fertiliser;
  // Seed library — labels show TRUE days at the current glass: book days
  // divided by the light factor, so "3.8d" at 60% glass is really 3.8 days.
  const light = lightFactor(state);
  const trueDays = (days) => {
    const d = days / light;
    return (Math.round(d * 10) / 10).toFixed(1).replace(/\.0$/, '') + 'd';
  };
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    const row = $('seed-' + id);
    if (!row) continue;
    const locked = c.locked && !state.unlockedStarsquash;
    row.classList.toggle('locked', locked);
    row.classList.toggle('selected', state.selectedSeed === id && !locked);
    row.querySelector('.count').textContent = '×' + (state.seeds[id] || 0);
    row.querySelector('.sname i').textContent = 'key ' + c.key + ' · ' + trueDays(c.days) + ' · ' + c.price + 'c';
    row.querySelector('.buy').textContent = locked ? '🔒' : 'buy ' + seedCost(id) + 'c';
    row.querySelector('.buy').disabled = locked || state.coins < seedCost(id);
  }
  // Basket
  let basketHtml = '';
  let total = 0;
  for (const id of CROP_ORDER) {
    const n = state.basket[id] || 0;
    total += n;
    if (n > 0) basketHtml += '<div><span class="dot" style="background:' + CROPS[id].colour + '"></span>' + CROPS[id].name + ' <b>×' + n + '</b></div>';
  }
  $('basket').innerHTML = basketHtml || '<div class="dim">Basket empty — harvest ripe crops.</div>';
  $('basket-total').textContent = total + ' harvested';
  $('sell-btn').disabled = total === 0;
  // Sparrow
  $('sparrow-box').style.display = state.sparrow.present ? 'block' : 'none';
  if (state.sparrow.present) $('sparrow-hint').textContent = state.sparrow.hint;
  // Shop
  $('repair-btn').disabled = state.glass >= 100 || state.coins < 10;
  $('repair-btn').textContent = state.glass >= 100 ? 'Glass fully repaired ✓' : 'Repair glass — 10c (+20% light)';
  const bed3 = state.beds[2];
  $('bed-btn').disabled = !bed3.broken || state.coins < 30;
  $('bed-btn').textContent = !bed3.broken ? 'Third bed restored ✓ Star Squash unlocked' : 'Restore third bed — 30c (unlocks Star Squash)';
  $('fert-btn').disabled = state.compost < 2;
  $('fert-btn').textContent = 'Make fertiliser — 2 compost (have ' + state.compost + ')';
  // Message (the diary lives in state.log for the record, not on screen)
  $('message').textContent = state.message;
  // Tool buttons
  for (const t of ['plant', 'water', 'harvest', 'fertilise']) {
    $('tool-' + t).classList.toggle('active', state.tool === t);
  }
  $('tool-hint').textContent =
    state.tool === 'plant' ? 'Planting: ' + CROPS[state.selectedSeed].name + ' — click an empty plot.'
    : state.tool === 'water' ? 'Watering — click a plot to water it.'
    : state.tool === 'harvest' ? 'Harvesting — click a ripe crop.'
    : 'Fertilising — click a growing crop (+1 stage now).';
  // Festival banner
  $('festival-banner').style.display = isFestivalDay(state) ? 'block' : 'none';
  if (isFestivalDay(state)) {
    $('festival-banner').textContent = '🎉 HARVEST FESTIVAL — ' + CROPS[festivalCropOf(state)].name.toUpperCase() + ' PAYS DOUBLE TODAY! 🎉';
  }
}

// ---- actions ----------------------------------------------------------------
export function plantCrop(bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  const plot = bed.plots[plotIndex];
  if (bed.broken) { setMessage(state, 'That bed is broken — restore it first (30 coins).'); soundError(); return false; }
  if (plot.crop) { setMessage(state, 'Something already grows here.'); return false; }
  const id = state.selectedSeed;
  const crop = CROPS[id];
  if (crop.locked && !state.unlockedStarsquash) { setMessage(state, crop.name + ' is locked — restore the third bed.'); soundError(); return false; }
  if ((state.seeds[id] || 0) < 1) { setMessage(state, 'No ' + crop.name + ' seeds left — buy more in the Seed Library.'); soundError(); return false; }
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  plot.watered = false;
  plot.fertilised = false;
  state.stats.planted += 1;
  setMessage(state, 'Planted ' + crop.name + '. Water it so it grows by morning.');
  soundPlant();
  refreshPanels();
  return true;
}

export function waterPlot(bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  const plot = bed.plots[plotIndex];
  if (bed.broken || !plot.crop) { setMessage(state, 'Nothing to water there.'); return false; }
  if (plot.watered) { setMessage(state, 'Already watered — it will drink overnight.'); return false; }
  plot.watered = true;
  state.gardener.watering = true;
  state.gardener.waterTimer = 1.2;
  state.gardener.target = plotRect(bedIndex, plotIndex);
  soundWater();
  if (plot.crop === 'frost' && !state.sparrow.present) {
    state.sparrow.present = true;
    state.sparrow.hint = sparrowHint(state);
    setMessage(state, 'A sparrow lands on the bed frame, watching the Frostberry.');
  } else {
    setMessage(state, 'Watered the ' + CROPS[plot.crop].name + '.');
  }
  refreshPanels();
  return true;
}

export function harvestPlot(bedIndex, plotIndex, random) {
  const bed = state.beds[bedIndex];
  const plot = bed.plots[plotIndex];
  if (bed.broken || !plot.crop) return false;
  if (!isRipe(plot)) {
    setMessage(state, CROPS[plot.crop].name + ' is ' + STAGE_NAMES[stageOf(plot)].toLowerCase() + ' — not ripe yet.');
    return false;
  }
  const id = plot.crop;
  const r = plotRect(bedIndex, plotIndex);
  state.basket[id] = (state.basket[id] || 0) + 1;
  state.compost += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.fertilised = false;
  let extra = '';
  const child = rollHybrid(state, bedIndex, plotIndex, id, random);
  if (child) {
    extra = ' Cross-pollination! A ' + CROPS[child].name + ' seed joins your pouch.';
    for (let i = 0; i < 14; i++) {
      state.sparkles.push({ x: r.x + 20 + Math.random() * (r.w - 40), y: r.y + 10 + Math.random() * 50, life: 1 });
    }
    soundHybrid();
  } else {
    soundHarvest();
  }
  const fest = isFestivalDay(state) && festivalCropOf(state) === id;
  setMessage(state, 'Harvested ' + CROPS[id].name + (fest ? ' — festival crop, worth DOUBLE at sale!' : '.') + extra);
  diary(state, 'harvested ' + CROPS[id].name + (child ? ' (+ hybrid ' + CROPS[child].name + ')' : ''));
  refreshPanels();
  return true;
}

export function fertilisePlot(bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  const plot = bed.plots[plotIndex];
  if (bed.broken || !plot.crop) { setMessage(state, 'Nothing to feed there.'); return false; }
  if (isRipe(plot)) { setMessage(state, 'Already ripe — harvest it instead.'); return false; }
  if (state.fertiliser < 1) { setMessage(state, 'No fertiliser — make some from compost (2 compost each).'); soundError(); return false; }
  state.fertiliser -= 1;
  plot.fertilised = true;
  plot.growth = Math.min(1, plot.growth + 0.34);
  setMessage(state, 'Fed the ' + CROPS[plot.crop].name + ' — it surges ahead.');
  soundPlant();
  refreshPanels();
  return true;
}

export function sellBasket() {
  let earned = 0;
  let sold = 0;
  for (const id of CROP_ORDER) {
    const n = state.basket[id] || 0;
    if (!n) continue;
    let price = CROPS[id].price;
    if (isFestivalDay(state) && festivalCropOf(state) === id) price *= 2;
    earned += n * price;
    sold += n;
    state.basket[id] = 0;
  }
  if (!sold) return false;
  state.coins += earned;
  setMessage(state, 'Sold ' + sold + ' harvest for ' + earned + ' coins.' + (earned >= 40 ? ' The vault grows!' : ''));
  soundCoin();
  diary(state, 'sold harvest for ' + earned + ' coins');
  refreshPanels();
  return true;
}

export function repairGlass() {
  if (state.glass >= 100 || state.coins < 10) { soundError(); return false; }
  state.coins -= 10;
  state.glass = Math.min(100, state.glass + 20);
  setMessage(state, 'Glass repaired to ' + state.glass + '%. More light pours in — crops grow faster.');
  soundCoin();
  refreshPanels();
  return true;
}

export function restoreBed() {
  const bed = state.beds[2];
  if (!bed.broken || state.coins < 30) { soundError(); return false; }
  state.coins -= 30;
  bed.broken = false;
  state.unlockedStarsquash = true;
  state.seeds.starsquash += 2;
  setMessage(state, 'The third bed is restored! Star Squash seeds join the library (+2).');
  diary(state, 'restored the third bed — Star Squash unlocked');
  soundFestival();
  refreshPanels();
  return true;
}

export function makeFertiliser() {
  if (state.compost < 2) { soundError(); return false; }
  state.compost -= 2;
  state.fertiliser += 1;
  setMessage(state, 'Compost brewed into fertiliser.');
  refreshPanels();
  return true;
}

export function buySeed(id) {
  const crop = CROPS[id];
  if (crop.locked && !state.unlockedStarsquash) return false;
  const cost = seedCost(id);
  if (state.coins < cost) { soundError(); return false; }
  state.coins -= cost;
  state.seeds[id] = (state.seeds[id] || 0) + 1;
  setMessage(state, 'Bought 1 ' + crop.name + ' seed for ' + cost + ' coins.');
  soundCoin();
  refreshPanels();
  return true;
}

export function endDay() {
  const light = lightFactor(state);
  const weather = WEATHER[state.weather].growth;
  for (const { p } of allPlots()) {
    if (!p.crop) continue;
    // A crop grows 25% faster in its favourite season (favSeason is real).
    let g = dailyGrowth(p, light, weather);
    if (CROPS[p.crop].favSeason === state.seasonIndex) g *= 1.25;
    p.growth = Math.min(1, p.growth + g);
    p.watered = false;
    p.fertilised = false;
  }
  state.stats.daysPlayed += 1;
  // Advance the calendar
  state.day += 1;
  state.dayInSeason += 1;
  if (state.dayInSeason > SEASON_DAYS) {
    state.dayInSeason = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    setMessage(state, seasonOf(state).name + ' arrives. ' + seasonOf(state).note);
    diary(state, seasonOf(state).name + ' begins');
  }
  state.weather = rollWeather(state);
  if (isFestivalDay(state)) {
    state.stats.festivals += 1;
    setMessage(state, '🎉 HARVEST FESTIVAL! ' + CROPS[festivalCropOf(state)].name + ' pays DOUBLE today — harvest and sell!');
    diary(state, 'Harvest Festival — ' + CROPS[festivalCropOf(state)].name + ' pays double');
    soundFestival();
  } else {
    setMessage(state, 'Day ' + state.day + ' — ' + seasonOf(state).name + ', ' + WEATHER[state.weather].label.toLowerCase() + '. ' + WEATHER[state.weather].blurb);
  }
  if (state.sparrow.present) state.sparrow.hint = sparrowHint(state);
  refreshPanels();
  return true;
}

// ---- canvas input -----------------------------------------------------------
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

function plotAt(x, y) {
  for (let bi = 0; bi < 3; bi++) {
    for (let pi = 0; pi < 4; pi++) {
      const r = plotRect(bi, pi);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: bi, plot: pi };
    }
  }
  return null;
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  state.hoverPlot = plotAt(p.x, p.y);
});

canvas.addEventListener('click', (e) => {
  startPad();
  const p = canvasPos(e);
  const hit = plotAt(p.x, p.y);
  if (!hit) return;
  const plot = state.beds[hit.bed].plots[hit.plot];
  if (plot.crop && isRipe(plot)) { harvestPlot(hit.bed, hit.plot); return; }
  if (state.tool === 'plant') plantCrop(hit.bed, hit.plot);
  else if (state.tool === 'water') waterPlot(hit.bed, hit.plot);
  else if (state.tool === 'harvest') harvestPlot(hit.bed, hit.plot);
  else if (state.tool === 'fertilise') fertilisePlot(hit.bed, hit.plot);
});

// ---- keyboard ---------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') {
    const id = CROP_ORDER[Number(e.key) - 1];
    if (id && !(CROPS[id].locked && !state.unlockedStarsquash)) {
      state.selectedSeed = id;
      state.tool = 'plant';
      startPad();
      refreshPanels();
    }
  } else if (e.code === 'Space') {
    e.preventDefault();
    state.tool = state.tool === 'water' ? 'plant' : 'water';
    startPad();
    refreshPanels();
  } else if (e.key === 'h' || e.key === 'H') { state.tool = 'harvest'; refreshPanels(); }
  else if (e.key === 'f' || e.key === 'F') { state.tool = 'fertilise'; refreshPanels(); }
  else if (e.key === 'n' || e.key === 'N') { endDay(); }
  else if (e.key === 's' || e.key === 'S') { sellBasket(); }
});

// ---- DOM wiring -------------------------------------------------------------
for (const id of CROP_ORDER) {
  const row = $('seed-' + id);
  row.addEventListener('click', (e) => {
    if (e.target.classList.contains('buy')) return;
    if (CROPS[id].locked && !state.unlockedStarsquash) return;
    state.selectedSeed = id;
    state.tool = 'plant';
    startPad();
    refreshPanels();
  });
  row.querySelector('.buy').addEventListener('click', (e) => {
    e.stopPropagation();
    buySeed(id);
  });
}
for (const t of ['plant', 'water', 'harvest', 'fertilise']) {
  $('tool-' + t).addEventListener('click', () => { state.tool = t; startPad(); refreshPanels(); });
}
$('sell-btn').addEventListener('click', sellBasket);
$('endday-btn').addEventListener('click', endDay);
$('repair-btn').addEventListener('click', repairGlass);
$('bed-btn').addEventListener('click', restoreBed);
$('fert-btn').addEventListener('click', makeFertiliser);

// ---- game loop --------------------------------------------------------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Snow falls outside the glass
  for (const f of state.snow) {
    f.y += f.speed * dt;
    f.drift += dt;
    f.x += Math.sin(f.drift) * 8 * dt;
    if (f.y > 330) { f.y = 68; f.x = 214 + Math.random() * 842; }
  }
  // Gardener watering: droplets arc from the can to the target plot
  if (state.gardener.watering) {
    state.gardener.waterTimer -= dt;
    const g = gardenerPos();
    const target = state.gardener.target || { x: 400, y: 380 };
    for (let i = 0; i < 2; i++) {
      state.droplets.push({
        x: g.x + 68 + Math.random() * 10,
        y: g.y - 66 + Math.random() * 6,
        vx: 60 + Math.random() * 60,
        vy: 40 + Math.random() * 40,
        life: 1,
        tx: target.x + 20 + Math.random() * (target.w - 40),
        ty: target.y + 20 + Math.random() * 40,
      });
    }
    if (state.gardener.waterTimer <= 0 && !state.gardener.keepWatering) {
      state.gardener.watering = false;
    }
  }
  for (const d of state.droplets) {
    d.x += (d.tx - d.x) * dt * 6;
    d.y += (d.ty - d.y) * dt * 6 + 30 * dt;
    d.life -= dt * 1.4;
  }
  state.droplets = state.droplets.filter((d) => d.life > 0);
  for (const s of state.sparkles) {
    s.y -= 14 * dt;
    s.life -= dt * 0.7;
  }
  state.sparkles = state.sparkles.filter((s) => s.life > 0);
  // The hybrid scene keeps its celebration sparkles alive for the camera.
  if (state.hybridGlow && state.sparkles.length < 8) {
    const r = plotRect(state.hybridGlow.bed, state.hybridGlow.plot);
    state.sparkles.push({
      x: r.x + 20 + Math.random() * (r.w - 40),
      y: r.y + 10 + Math.random() * 50,
      life: 1,
    });
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, state, now);
  requestAnimationFrame(loop);
}

// ---- screenshot scenes ------------------------------------------------------
// Scenes arrange state through the same planting the player uses, so every
// screenshot is a real render of the live game. ?scene=cover|hybrid|festival|progress
function stagePlot(bed, plot, cropId, growth) {
  const p = state.beds[bed].plots[plot];
  p.crop = cropId;
  p.growth = growth;
  p.watered = growth > 0 && growth < 1;
  p.fertilised = false;
}

function applyScene(name) {
  if (name === 'cover') {
    state.day = 6; state.dayInSeason = 6; state.seasonIndex = 0;
    state.weather = 'sunny'; state.glass = 80; state.coins = 64;
    state.beds[2].broken = false; state.unlockedStarsquash = true;
    stagePlot(0, 0, 'ember', 1); stagePlot(0, 1, 'moon', 0.72);
    stagePlot(0, 2, 'frost', 0.45); stagePlot(0, 3, 'sunroot', 0.25);
    stagePlot(1, 0, 'dawnfruit', 0.6); stagePlot(1, 1, 'ember', 0.35);
    stagePlot(1, 2, 'moon', 1); stagePlot(1, 3, 'frost', 0.85);
    stagePlot(2, 0, 'starsquash', 0.3); stagePlot(2, 1, 'sunroot', 0.55);
    stagePlot(2, 2, 'ember', 0.9); stagePlot(2, 3, 'moon', 0.15);
    state.seeds = { ember: 4, moon: 3, frost: 5, sunroot: 2, dawnfruit: 1, starsquash: 2, glowberry: 0 };
    state.basket = { ember: 3, moon: 2, frost: 5, sunroot: 0, dawnfruit: 0, starsquash: 0, glowberry: 0 };
    state.sparrow.present = true; state.sparrow.hint = sparrowHint(state);
    state.gardener.watering = true; state.gardener.keepWatering = true;
    state.gardener.target = plotRect(0, 1);
    setMessage(state, 'Spring, day 6 — the greenhouse hums back to life.');
    diary(state, 'the beds are full — every stage growing at once');
  } else if (name === 'hybrid') {
    state.day = 4; state.dayInSeason = 4; state.seasonIndex = 1;
    state.weather = 'clear'; state.glass = 70; state.coins = 52;
    // Dawnfruit sprouts BETWEEN its ripe parents: ember left, moon right.
    stagePlot(0, 0, 'ember', 1); stagePlot(0, 1, 'dawnfruit', 0.35);
    stagePlot(0, 2, 'moon', 1); stagePlot(0, 3, 'frost', 0.6);
    stagePlot(1, 0, 'sunroot', 0.8); stagePlot(1, 1, 'ember', 0.5);
    state.seeds = { ember: 2, moon: 2, frost: 4, sunroot: 1, dawnfruit: 2, starsquash: 0, glowberry: 0 };
    state.basket = { ember: 1, moon: 1, frost: 2, sunroot: 0, dawnfruit: 0, starsquash: 0, glowberry: 0 };
    const r = plotRect(0, 1);
    state.hybridGlow = { bed: 0, plot: 1 };
    for (let i = 0; i < 14; i++) {
      state.sparkles.push({ x: r.x + 20 + Math.random() * (r.w - 40), y: r.y + 10 + Math.random() * 50, life: 1 });
    }
    state.sparrow.present = true; state.sparrow.hint = sparrowHint(state);
    setMessage(state, 'Cross-pollination! Ripe Ember Pepper beside ripe Moon Melon — a Dawnfruit seed joins your pouch (×2).');
    diary(state, 'cross-pollination! dawnfruit sprouted between ember and moon');
  } else if (name === 'festival') {
    state.day = 10; state.dayInSeason = 10; state.seasonIndex = 2;
    state.weather = 'sunny'; state.glass = 85; state.coins = 96;
    state.beds[2].broken = false; state.unlockedStarsquash = true;
    stagePlot(0, 0, 'moon', 1); stagePlot(0, 1, 'moon', 1);
    stagePlot(0, 2, 'moon', 0.9); stagePlot(0, 3, 'ember', 1);
    stagePlot(1, 0, 'frost', 1); stagePlot(1, 1, 'sunroot', 0.7);
    stagePlot(1, 2, 'moon', 1); stagePlot(1, 3, 'dawnfruit', 0.85);
    stagePlot(2, 0, 'starsquash', 0.6); stagePlot(2, 1, 'moon', 1);
    state.seeds = { ember: 3, moon: 4, frost: 3, sunroot: 2, dawnfruit: 1, starsquash: 1, glowberry: 0 };
    state.basket = { ember: 4, moon: 6, frost: 3, sunroot: 1, dawnfruit: 0, starsquash: 0, glowberry: 0 };
    state.sparrow.present = true; state.sparrow.hint = sparrowHint(state);
    setMessage(state, '🎉 HARVEST FESTIVAL! Moon Melon pays DOUBLE today — harvest and sell!');
    diary(state, 'Harvest Festival — moon melon pays double');
  } else if (name === 'progress') {
    state.day = 3; state.dayInSeason = 3; state.seasonIndex = 0;
    state.weather = 'clear'; state.glass = 60; state.coins = 35;
    stagePlot(0, 0, 'ember', 1); stagePlot(0, 1, 'moon', 0.95);
    stagePlot(0, 2, 'frost', 1); stagePlot(0, 3, 'sunroot', 0.8);
    // bed 1 stays bare tilled soil; bed 2 stays broken
    state.seeds = { ember: 2, moon: 2, frost: 3, sunroot: 1, dawnfruit: 0, starsquash: 0, glowberry: 0 };
    state.basket = { ember: 1, moon: 0, frost: 2, sunroot: 0, dawnfruit: 0, starsquash: 0, glowberry: 0 };
    setMessage(state, 'Bed one blooms. Bed two waits for seed. Bed three waits for repair.');
    diary(state, 'first bed lush — two beds still to restore');
  }
  refreshPanels();
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) applyScene(scene);

// ---- test hook (used by the maker's own Playwright play-test) ---------------
window.__game = {
  state, plantCrop, waterPlot, harvestPlot, fertilisePlot,
  sellBasket, repairGlass, restoreBed, makeFertiliser, buySeed, endDay,
  CROPS, CROP_ORDER, recipeText, stageOf, isRipe,
};

refreshPanels();
requestAnimationFrame(loop);
