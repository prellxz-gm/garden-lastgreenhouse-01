// crops.js — every crop in the seed library: its schedule, price, look and
// the season that rewards it. Growth is a 0..1 number; the visible stage is
// derived from it so plants are recognisable at every stage.

export const CROPS = {
  ember: {
    id: 'ember', name: 'Ember Pepper', key: '1',
    days: 3, price: 12, colour: '#e8491d', leaf: '#3f7d2c', bud: '#ffb37d', leafS: 1.0,
    favSeason: 1, // Summer
    blurb: 'A pepper that holds summer heat in its skin.',
  },
  moon: {
    id: 'moon', name: 'Moon Melon', key: '2',
    days: 4, price: 18, colour: '#c9d6ff', leaf: '#2c6e4f', bud: '#e8ecff', leafS: 1.3,
    favSeason: 2, // Autumn
    blurb: 'Pale rind, sweet flesh; it ripens by moonlight.',
  },
  frost: {
    id: 'frost', name: 'Frostberry', key: '3',
    days: 2, price: 8, colour: '#7fd4ff', leaf: '#2f6b4a', bud: '#bfeaff', leafS: 0.8,
    favSeason: 3, // Winter
    blurb: 'Quick, hardy, and loved by the sparrow.',
  },
  sunroot: {
    id: 'sunroot', name: 'Sunroot', key: '4',
    days: 5, price: 25, colour: '#ffb400', leaf: '#4a7d2c', bud: '#ffe066', leafS: 1.15,
    favSeason: 0, // Spring
    blurb: 'Slow and golden; the root of the first spring.',
  },
  dawnfruit: {
    id: 'dawnfruit', name: 'Dawnfruit', key: '5',
    days: 4, price: 40, colour: '#ff7ad9', leaf: '#3f7d2c', bud: '#ffb3e6', leafS: 1.1,
    favSeason: 0,
    hybrid: true,
    blurb: 'Hybrid — ember pepper beside moon melon. Tastes like sunrise.',
  },
  glowberry: {
    id: 'glowberry', name: 'Glowberry', key: '6',
    days: 3, price: 32, colour: '#b6ff5e', leaf: '#2c6e4f', bud: '#d8ff9e', leafS: 0.85,
    favSeason: 3,
    hybrid: true,
    blurb: 'Hybrid — frostberry beside sunroot. It glows faintly at dusk.',
  },
  starsquash: {
    id: 'starsquash', name: 'Star Squash', key: '7',
    days: 6, price: 35, colour: '#8a5cff', leaf: '#2f6b4a', bud: '#cdb2ff', leafS: 1.4,
    favSeason: 2,
    locked: true,
    blurb: 'Unlocked by restoring the third bed. Heavy, star-flecked, rare.',
  },
};

export const CROP_ORDER = ['ember', 'moon', 'frost', 'sunroot', 'dawnfruit', 'glowberry', 'starsquash'];

// Visible stage from growth: 0 seed, 1 sprout, 2 growing, 3 budding, 4 ripe.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function isRipe(plot) {
  return !!plot.crop && plot.growth >= 1;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Ripe'];

// How much a plot grows in one day. Watered crops grow by the book;
// thirsty ones crawl. Light (glass repair) and weather bend the rate.
export function dailyGrowth(plot, lightFactor, weatherFactor) {
  const crop = CROPS[plot.crop];
  const base = 1 / crop.days;
  const water = plot.watered ? 1 : 0.2;
  const food = plot.fertilised ? 1.5 : 1;
  return base * water * food * lightFactor * weatherFactor;
}
