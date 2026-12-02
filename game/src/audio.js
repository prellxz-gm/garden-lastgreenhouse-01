// audio.js — every sound is synthesized with WebAudio. No audio files,
// no network. A tiny helper builds plucks, droplets and chimes; the
// greenhouse hums a soft pad once the player first interacts.

let ctx = null;
let padOn = false;

function audio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (e) {
    return null;
  }
}

function tone(freq, dur, type, gain, when) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + (when || 0);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function soundPlant() {
  tone(392, 0.12, 'triangle', 0.1);
  tone(523, 0.16, 'triangle', 0.08, 0.05);
}

export function soundWater() {
  tone(880, 0.07, 'sine', 0.06);
  tone(660, 0.07, 'sine', 0.06, 0.07);
  tone(990, 0.09, 'sine', 0.05, 0.14);
}

export function soundHarvest() {
  tone(523, 0.12, 'sine', 0.1);
  tone(659, 0.12, 'sine', 0.1, 0.06);
  tone(784, 0.2, 'sine', 0.11, 0.12);
}

export function soundHybrid() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.07));
}

export function soundCoin() {
  tone(1047, 0.1, 'square', 0.05);
  tone(1319, 0.16, 'square', 0.05, 0.07);
}

export function soundFestival() {
  [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, i * 0.11));
}

export function soundError() {
  tone(180, 0.15, 'sawtooth', 0.05);
}

export function startPad() {
  const ac = audio();
  if (!ac || padOn) return;
  padOn = true;
  try {
    const g = ac.createGain();
    g.gain.value = 0.025;
    g.connect(ac.destination);
    [220, 277, 330].forEach((f) => {
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.connect(g);
      o.start();
    });
  } catch (e) { /* headless or blocked audio stays silent */ }
}
