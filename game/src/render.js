// render.js — every pixel of the greenhouse is drawn here on one canvas:
// the snowy glass wall, the warm light, the beds and their crops at every
// growth stage, the gardener with her watering can, and the sparrow.
// Nothing is an image file; all art is procedural canvas drawing.

import { CROPS, stageOf } from './crops.js';
import { SEASONS, WEATHER, isFestivalDay } from './seasons.js';

export const W = 1280;
export const H = 720;

// Garden geometry (canvas pixels). DOM panels cover the left 214px and the
// right 224px; the canvas draws the greenhouse between them.
export const GARDEN = { x: 214, y: 68, w: 842, h: 592 };
export const BED = { x: 268, w: 736, h: 92, gap: 22, firstY: 316 };
export const PLOT = { w: 172, gap: 16, h: 92 };

export function plotRect(bedIndex, plotIndex) {
  const x = BED.x + plotIndex * (PLOT.w + PLOT.gap);
  const y = BED.firstY + bedIndex * (BED.h + BED.gap);
  return { x, y, w: PLOT.w, h: PLOT.h };
}

export function gardenerPos() {
  return { x: 236, y: 618 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScene(ctx, state, t) {
  const dim = WEATHER[state.weather].dim;
  drawGlassWall(ctx, state, t, dim);
  drawFloor(ctx, state, t);
  drawBeds(ctx, state, t);
  drawSparrow(ctx, state, t);
  drawGardener(ctx, state, t);
  drawParticles(ctx, state);
  drawWarmLight(ctx, state, t, dim);
  if (isFestivalDay(state)) drawBunting(ctx, t);
}

function drawGlassWall(ctx, state, t, dim) {
  const g = GARDEN;
  // Snowy sky outside
  const sky = ctx.createLinearGradient(0, g.y, 0, 330);
  sky.addColorStop(0, '#a8c4e0');
  sky.addColorStop(1, '#dfeaf5');
  ctx.fillStyle = sky;
  ctx.fillRect(g.x, g.y, g.w, 262);
  // Drifting snow outside the glass
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const f of state.snow) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant pines under snow
  ctx.fillStyle = 'rgba(90,120,110,0.55)';
  for (let i = 0; i < 7; i++) {
    const x = g.x + 40 + i * 115 + (i % 2) * 30;
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.lineTo(x + 26, 238);
    ctx.lineTo(x + 52, 300);
    ctx.closePath();
    ctx.fill();
  }
  // Glass panes + mullions
  ctx.strokeStyle = 'rgba(70,52,32,0.9)';
  ctx.lineWidth = 7;
  for (let i = 0; i <= 6; i++) {
    const x = g.x + (i * g.w) / 6;
    ctx.beginPath();
    ctx.moveTo(x, g.y);
    ctx.lineTo(x, 330);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(g.x, 200);
  ctx.lineTo(g.x + g.w, 200);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(g.x, 330);
  ctx.lineTo(g.x + g.w, 330);
  ctx.stroke();
  // Frost creeping in at the pane corners
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 6; i++) {
    const x = g.x + i * (g.w / 6);
    ctx.beginPath();
    ctx.moveTo(x, g.y);
    ctx.lineTo(x + 46, g.y);
    ctx.lineTo(x, g.y + 52);
    ctx.closePath();
    ctx.fill();
  }
  // Blizzard haze over the glass
  if (dim > 0) {
    ctx.fillStyle = 'rgba(210,225,240,' + (dim * 0.55) + ')';
    ctx.fillRect(g.x, g.y, g.w, 262);
  }
}

function drawFloor(ctx, state, t) {
  const g = GARDEN;
  const fl = ctx.createLinearGradient(0, 330, 0, 660);
  fl.addColorStop(0, '#8a6a44');
  fl.addColorStop(1, '#6b4f30');
  ctx.fillStyle = fl;
  ctx.fillRect(g.x, 330, g.w, 330);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 360; y < 660; y += 42) {
    ctx.beginPath();
    ctx.moveTo(g.x, y);
    ctx.lineTo(g.x + g.w, y);
    ctx.stroke();
  }
  // A woven rug by the beds
  ctx.fillStyle = '#a34d3f';
  rr(ctx, g.x + 30, 606, 190, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  rr(ctx, g.x + 42, 614, 166, 24, 6);
  ctx.fill();
}

function drawBeds(ctx, state, t) {
  state.beds.forEach((bed, bi) => {
    const y = BED.firstY + bi * (BED.h + BED.gap);
    // Wooden bed frame
    ctx.fillStyle = bed.broken ? '#5c4630' : '#7a5a34';
    rr(ctx, BED.x - 10, y - 8, BED.w + 20, BED.h + 16, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, BED.x - 10, y + BED.h - 2, BED.w + 20, 10, 6);
    ctx.fill();
    bed.plots.forEach((plot, pi) => {
      const r = plotRect(bi, pi);
      drawPlot(ctx, state, bed, plot, r, t, bi, pi);
    });
    if (bed.broken) {
      // Broken bed: cracked boards and a repair sign
      ctx.strokeStyle = 'rgba(20,12,6,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(BED.x + 60, y + 8);
      ctx.lineTo(BED.x + 180, y + BED.h - 8);
      ctx.moveTo(BED.x + 420, y + 6);
      ctx.lineTo(BED.x + 330, y + BED.h - 6);
      ctx.stroke();
      ctx.fillStyle = '#f3e2c2';
      rr(ctx, BED.x + 218, y + 22, 300, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#5c3a1e';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('BROKEN BED — repair 30 coins', BED.x + 368, y + 50);
      ctx.textAlign = 'left';
    }
  });
}

function drawPlot(ctx, state, bed, plot, r, t, bi, pi) {
  const hover = state.hoverPlot && state.hoverPlot.bed === bi && state.hoverPlot.plot === pi;
  // Soil
  ctx.fillStyle = plot.watered ? '#4a2f1a' : '#5d3d22';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Tilled rows
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (i * r.h) / 4);
    ctx.lineTo(r.x + r.w - 8, r.y + (i * r.h) / 4);
    ctx.stroke();
  }
  if (hover) {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
    ctx.stroke();
  }
  if (plot.watered && plot.crop) {
    // Water sheen
    ctx.fillStyle = 'rgba(120,180,255,0.18)';
    rr(ctx, r.x + 4, r.y + r.h - 16, r.w - 8, 10, 5);
    ctx.fill();
  }
  if (!plot.crop) {
    // Empty plot: a few hopeful seed dots
    ctx.fillStyle = 'rgba(255,235,200,0.5)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(r.x + 40 + i * 48, r.y + r.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  drawCrop(ctx, plot, r, t);
  if (plot.fertilised) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('✦ fed', r.x + 8, r.y + 18);
  }
}

function drawCrop(ctx, plot, r, t) {
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 10;
  const sway = Math.sin(t / 900 + cx) * (stage >= 2 ? 2 : 0);
  ctx.strokeStyle = crop.leaf;
  ctx.fillStyle = crop.leaf;
  ctx.lineWidth = 4;
  if (stage === 0) {
    // Seed: three dots in the soil, the middle one tinted the crop's colour
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = i === 0 ? crop.colour : '#e8dcc0';
      ctx.beginPath();
      ctx.arc(cx + i * 14, base - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const h = [0, 22, 38, 52, 58][stage];
  // Stem
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway * 1.5, base - h);
  ctx.stroke();
  // Leaves: size and tilt vary per crop (broad melon leaves vs small
  // frost leaves), so crops are recognisable before they ripen.
  const leafS = crop.leafS || 1;
  const tilt = ((crop.id.charCodeAt(0) * 7 + crop.id.length) % 10) / 10 * 0.6 - 0.3;
  const leaf = (dx, dy, s) => {
    ctx.beginPath();
    ctx.ellipse(cx + dx, base - dy, 13 * s * leafS, 6 * s * leafS, (dx > 0 ? -0.5 : 0.5) + tilt, 0, Math.PI * 2);
    ctx.fill();
  };
  if (stage >= 1) { leaf(-12, 12, 0.8); leaf(12, 14, 0.8); }
  if (stage >= 2) {
    leaf(-15, 26, 1); leaf(15, 30, 1);
    if (leafS >= 1.15) leaf(0, 34, 0.9); // broad-leaf crops sprout a third, central leaf
  }
  if (stage >= 3) {
    // Bud tinted with the crop's own colour, never the same pale bud twice
    ctx.fillStyle = crop.bud || '#fff3c4';
    ctx.beginPath();
    ctx.arc(cx + sway * 1.5, base - h - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
  }
  if (stage >= 4) {
    // Ripe fruit, glowing softly
    const glow = ctx.createRadialGradient(cx, base - h - 6, 2, cx, base - h - 6, 34);
    glow.addColorStop(0, crop.colour + 'cc');
    glow.addColorStop(1, crop.colour + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, base - h - 6, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.colour;
    const fruit = [[-16, -h + 2, 9], [14, -h - 8, 10], [0, -h - 18, 9]];
    for (const [fx, fy, fr] of fruit) {
      ctx.beginPath();
      ctx.arc(cx + fx, base + fy, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(cx + fx - 3, base + fy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.colour;
    }
    // Ripe shimmer
    const tw = 0.5 + 0.5 * Math.sin(t / 300 + cx);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + tw * 0.3) + ')';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('✦', cx + 22, base - h - 14);
  }
}

function drawGardener(ctx, state, t) {
  const p = gardenerPos();
  const watering = state.gardener.watering;
  const bob = Math.sin(t / 500) * (watering ? 0 : 1.5);
  const x = p.x;
  const y = p.y + bob;
  // Boots
  ctx.fillStyle = '#4a3220';
  rr(ctx, x - 12, y - 8, 12, 10, 3);
  ctx.fill();
  rr(ctx, x + 2, y - 8, 12, 10, 3);
  ctx.fill();
  // Apron dress
  ctx.fillStyle = '#7d9b57';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 52);
  ctx.lineTo(x + 13, y - 52);
  ctx.lineTo(x + 18, y - 8);
  ctx.lineTo(x - 18, y - 8);
  ctx.closePath();
  ctx.fill();
  // Shirt + arm to the can
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.arc(x, y - 56, 11, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(x + 2, y - 74, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 82, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9822e';
  rr(ctx, x - 7, y - 96, 18, 12, 4);
  ctx.fill();
  // Arm + watering can, tilted while watering
  const tilt = watering ? -0.5 : -0.12;
  ctx.save();
  ctx.translate(x + 14, y - 52);
  ctx.rotate(tilt);
  ctx.strokeStyle = '#e8dcc8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 2);
  ctx.stroke();
  // Can body
  ctx.fillStyle = '#5b8fa8';
  rr(ctx, 12, -8, 26, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#3f6d84';
  rr(ctx, 12, -8, 26, 7, 5);
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#5b8fa8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(36, -2);
  ctx.lineTo(52, -12);
  ctx.stroke();
  // Rose head
  ctx.fillStyle = '#3f6d84';
  ctx.beginPath();
  ctx.arc(54, -13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name tag
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  rr(ctx, x - 30, y + 6, 64, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEEPER', x + 2, y + 19);
  ctx.textAlign = 'left';
}

function drawSparrow(ctx, state, t) {
  if (!state.sparrow.present) return;
  const x = 1000 + Math.sin(t / 1400) * 6;
  const y = 306 + Math.sin(t / 700) * 2;
  // Perched on the top bed frame
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 11, y - 8, 6, 0, Math.PI * 2);
  ctx.fill();
  // Wing + beak + tail
  ctx.fillStyle = '#6b4f30';
  ctx.beginPath();
  ctx.ellipse(x - 2, y + 1, 8, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 9);
  ctx.lineTo(x + 22, y - 6);
  ctx.lineTo(x + 16, y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(x + 13, y - 10, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Little song notes
  const n = 0.5 + 0.5 * Math.sin(t / 350);
  ctx.fillStyle = 'rgba(60,40,20,' + (0.4 + n * 0.4) + ')';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('♪', x + 24, y - 20 - n * 6);
}

function drawParticles(ctx, state) {
  // Water droplets arcing from the can
  ctx.fillStyle = 'rgba(140,200,255,0.85)';
  for (const d of state.droplets) {
    ctx.globalAlpha = Math.max(0, d.life);
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Hybrid sparkles
  for (const s of state.sparkles) {
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('✦', s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

function drawWarmLight(ctx, state, t, dim) {
  const g = GARDEN;
  const warm = ctx.createRadialGradient(640, 300, 60, 640, 300, 620);
  warm.addColorStop(0, 'rgba(255,214,130,' + (0.20 - dim * 0.12) + ')');
  warm.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(g.x, g.y, g.w, g.h);
  // Hanging lamp glow
  const flick = 0.85 + 0.15 * Math.sin(t / 800);
  const lamp = ctx.createRadialGradient(640, 130, 4, 640, 130, 120);
  lamp.addColorStop(0, 'rgba(255,230,160,' + (0.8 * flick) + ')');
  lamp.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(640, 130, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(638, 68, 4, 44);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(640, 122, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawBunting(ctx, t) {
  // Festival bunting across the glass
  const flags = ['#e8491d', '#ffb400', '#7fd4ff', '#ff7ad9', '#b6ff5e', '#8a5cff'];
  ctx.strokeStyle = 'rgba(60,40,20,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(230, 96);
  ctx.quadraticCurveTo(640, 150, 1040, 96);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const x = 250 + i * 56;
    const y = 96 + Math.sin((x - 230) / 810 * Math.PI) * 44 + Math.sin(t / 600 + i) * 2;
    ctx.fillStyle = flags[i % flags.length];
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
    ctx.lineTo(x, y + 20);
    ctx.closePath();
    ctx.fill();
  }
}

export function seasonSkyColour(state) {
  return SEASONS[state.seasonIndex].sky;
}
