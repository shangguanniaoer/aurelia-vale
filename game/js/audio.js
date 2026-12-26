// audio.js — tiny WebAudio synth: footsteps are silent, but pickups, quest
// chimes, splashes and the car engine all sing. No audio files, no network.

let ctx = null;
let engineOsc = null, engineGain = null;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  coin() { tone(1318, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
  shard() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, null, i * 0.08)); },
  pickup() { tone(660, 0.12, 'triangle', 0.1, 990); },
  questStart() { [523, 659, 784].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, null, i * 0.1)); },
  questDone() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.12)); },
  discover() { tone(1046, 0.35, 'sine', 0.1); tone(1568, 0.45, 'sine', 0.08, null, 0.14); },
  splash() { tone(320, 0.25, 'sine', 0.08, 90); },
  bite() { tone(1400, 0.08, 'square', 0.06); tone(1400, 0.08, 'square', 0.06, null, 0.13); },
  door() { tone(180, 0.1, 'square', 0.07, 120); },
  horn() { tone(392, 0.28, 'sawtooth', 0.06); tone(494, 0.28, 'sawtooth', 0.05); },
  levelUp() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.28, 'square', 0.05, null, i * 0.1)); },
  shutter() { tone(2400, 0.04, 'square', 0.07); tone(1200, 0.07, 'square', 0.06, null, 0.06); },
};

// The engine is one sawtooth whose pitch follows the car's speed.
export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth'; engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }
  if (engineOsc) {
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(55 + Math.abs(speedRatio) * 165, t, 0.08);
    engineGain.gain.setTargetAtTime(on ? 0.035 + Math.abs(speedRatio) * 0.03 : 0, t, 0.1);
    if (!on) { const o = engineOsc; setTimeout(() => { try { o.stop(); } catch {} }, 400); engineOsc = null; }
  }
}
