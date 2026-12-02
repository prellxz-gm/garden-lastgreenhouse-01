// hybrids.js — cross-pollination. When a ripe crop is harvested, each ripe
// neighbour of a compatible kind may leave behind a hybrid seed: the two
// parents meet across the bed edge and the greenhouse keeps the child.

import { CROPS } from './crops.js';

// [parent A, parent B, hybrid child]
export const HYBRID_RECIPES = [
  ['ember', 'moon', 'dawnfruit'],
  ['frost', 'sunroot', 'glowberry'],
];

export function hybridChild(a, b) {
  for (const [x, y, child] of HYBRID_RECIPES) {
    if ((a === x && b === y) || (a === y && b === x)) return child;
  }
  return null;
}

// Neighbours of a plot: left/right inside the same bed, plus the plot
// directly across in the bed above/below (beds sit close in the greenhouse).
export function neighbourPlots(state, bedIndex, plotIndex) {
  const out = [];
  const bed = state.beds[bedIndex];
  if (plotIndex > 0) out.push(bed.plots[plotIndex - 1]);
  if (plotIndex < bed.plots.length - 1) out.push(bed.plots[plotIndex + 1]);
  if (bedIndex > 0) out.push(state.beds[bedIndex - 1].plots[plotIndex]);
  if (bedIndex < state.beds.length - 1) out.push(state.beds[bedIndex + 1].plots[plotIndex]);
  return out;
}

// Called on harvest. Returns the hybrid crop id gained, or null.
// Chance is 1 in 2 per compatible ripe neighbour, so planting parents
// side by side is a real strategy, not a guarantee.
export function rollHybrid(state, bedIndex, plotIndex, harvestedId, random) {
  const rnd = random || Math.random;
  for (const n of neighbourPlots(state, bedIndex, plotIndex)) {
    if (!n.crop || n.growth < 1) continue;
    const child = hybridChild(harvestedId, n.crop);
    if (child && rnd() < 0.5) {
      state.seeds[child] = (state.seeds[child] || 0) + 1;
      state.stats.hybrids += 1;
      return child;
    }
  }
  return null;
}

export function recipeText() {
  return HYBRID_RECIPES.map(([a, b, c]) =>
    CROPS[a].name + ' + ' + CROPS[b].name + ' = ' + CROPS[c].name).join('  •  ');
}
