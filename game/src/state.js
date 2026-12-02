// state.js — the single source of truth for a run of The Last Greenhouse.
// Every rule in the game reads and writes this object; nothing else holds
// mutable game data. A fresh run starts from createState().

export function makePlot() {
  return { crop: null, growth: 0, watered: false, fertilised: false };
}

export function makeBed(broken) {
  return { broken: !!broken, plots: [makePlot(), makePlot(), makePlot(), makePlot()] };
}

export function createState() {
  return {
    // calendar
    day: 1,
    seasonIndex: 0, // 0 Spring, 1 Summer, 2 Autumn, 3 Winter
    dayInSeason: 1, // 1..10, day 10 is the festival
    weather: 'clear', // 'sunny' | 'clear' | 'blizzard'
    // vault
    coins: 40,
    compost: 2,
    fertiliser: 1,
    glass: 60, // percent repaired; more glass = more light = faster growth
    // inventories
    seeds: { ember: 4, moon: 3, frost: 5, sunroot: 2, dawnfruit: 0, starsquash: 0, glowberry: 0 },
    basket: { ember: 0, moon: 0, frost: 0, sunroot: 0, dawnfruit: 0, starsquash: 0, glowberry: 0 },
    // the greenhouse: bed 0 and 1 restored, bed 2 broken until repaired
    beds: [makeBed(false), makeBed(false), makeBed(true)],
    unlockedStarsquash: false,
    // input
    selectedSeed: 'ember',
    tool: 'plant', // 'plant' | 'water' | 'harvest' | 'fertilise'
    hoverPlot: null, // { bed, plot } under the mouse, or null
    // feedback
    message: 'Welcome, Keeper. Plant the first seeds before the snow thickens.',
    messageTimer: 0,
    festivalCrop: null, // crop id that pays double today (festival days only)
    // companions and animation
    sparrow: { present: false, hint: '' },
    gardener: { watering: false, waterTimer: 0, target: null, keepWatering: false },
    sparkles: [], // { x, y, life } hybrid celebration particles
    hybridGlow: null, // { bed, plot } kept sparkling for the hybrid screenshot scene
    droplets: [], // { x, y, life } watering particles
    snow: [], // { x, y, speed, size } snowflakes outside the glass
    // records
    stats: { planted: 0, harvested: 0, hybrids: 0, festivals: 0, daysPlayed: 0 },
    log: [], // short diary lines shown in the almanac panel
  };
}

export function diary(state, line) {
  state.log.unshift('Day ' + state.day + ' — ' + line);
  if (state.log.length > 6) state.log.length = 6;
}

export function setMessage(state, text, seconds) {
  state.message = text;
  state.messageTimer = seconds || 5;
}
