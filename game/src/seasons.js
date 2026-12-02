// seasons.js — the calendar. Ten days to a season, four seasons to a year,
// and every season ends in a festival where the season's favoured crop pays
// double. Weather rolls each morning and bends growth and light.

import { CROPS } from './crops.js';

export const SEASONS = [
  { name: 'Spring', fav: 'sunroot', sky: '#ffe9b8', note: 'The thaw. Sunroot wakes first.' },
  { name: 'Summer', fav: 'ember', sky: '#ffd27d', note: 'Long light. Ember Peppers swell.' },
  { name: 'Autumn', fav: 'moon', sky: '#ffc46b', note: 'Cool nights. Moon Melons sweeten.' },
  { name: 'Winter', fav: 'frost', sky: '#cfe4ff', note: 'Deep snow. Only Frostberry hurries.' },
];

export const SEASON_DAYS = 10;

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

export function isFestivalDay(state) {
  return state.dayInSeason === SEASON_DAYS;
}

export function festivalCropOf(state) {
  return seasonOf(state).fav;
}

// Light factor from glass repair: bare glass lets half the light through,
// a fully repaired roof lets it all in.
export function lightFactor(state) {
  return 0.5 + state.glass / 200;
}

export const WEATHER = {
  sunny: { label: 'Sunny spell', growth: 1.5, dim: 0, blurb: 'Bright sun through the glass — crops surge.' },
  clear: { label: 'Clear', growth: 1, dim: 0, blurb: 'A calm, clear day in the greenhouse.' },
  blizzard: { label: 'Blizzard', growth: 0.6, dim: 0.45, blurb: 'Snow hammers the glass. Light dims; growth slows.' },
};

export function rollWeather(state, random) {
  const rnd = random || Math.random;
  const winter = state.seasonIndex === 3;
  const r = rnd();
  if (winter) return r < 0.45 ? 'blizzard' : r < 0.75 ? 'clear' : 'sunny';
  return r < 0.3 ? 'sunny' : r < 0.72 ? 'clear' : 'blizzard';
}

// The sparrow visits watered Frostberry and hints at the season's reward.
export function sparrowHint(state) {
  const fav = CROPS[seasonOf(state).fav];
  const hints = [
    'The sparrow chirps: this season rewards ' + fav.name + '.',
    'The sparrow pecks at the glass: plant ' + fav.name + ' before the festival.',
    'The sparrow sings twice — the festival will favour ' + fav.name + '.',
  ];
  return hints[state.day % hints.length];
}
