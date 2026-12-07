// Small WebAudio synth for battle sound effects (own implementation, no assets). Saved on/off in localStorage.
const KEY = 'shard-isles-sfx';
export const SFX = { on: (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })(), played: 0 };
let ac = null, noiseBuf = null;
const ctx = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); const n = ac.sampleRate * 0.5; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); return ac; };
export const setSfx = (v) => { SFX.on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} };
function tone(a, t, { f0, f1 = f0, dur, type = 'square', vol = 0.12 }) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(a, t, { dur, vol = 0.15, lp = 3000 }) {
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = lp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur);
}
const P = {
  hit: (a, t) => { noise(a, t, { dur: 0.12, lp: 2500 }); tone(a, t, { f0: 180, f1: 60, dur: 0.12, type: 'square', vol: 0.1 }); },
  crit: (a, t) => { noise(a, t, { dur: 0.2, vol: 0.2, lp: 5000 }); tone(a, t, { f0: 600, f1: 90, dur: 0.22, type: 'sawtooth', vol: 0.12 }); },
  magic: (a, t) => { tone(a, t, { f0: 300, f1: 1200, dur: 0.3, type: 'sine', vol: 0.12 }); tone(a, t + 0.05, { f0: 450, f1: 1800, dur: 0.3, type: 'triangle', vol: 0.08 }); },
  heal: (a, t) => { [523, 659, 784].forEach((f, i) => tone(a, t + i * 0.08, { f0: f, dur: 0.18, type: 'sine', vol: 0.1 })); },
  ko: (a, t) => tone(a, t, { f0: 300, f1: 40, dur: 0.5, type: 'sawtooth', vol: 0.1 }),
  win: (a, t) => { [523, 659, 784, 1047].forEach((f, i) => tone(a, t + i * 0.12, { f0: f, dur: 0.25, type: 'square', vol: 0.09 })); },
  lose: (a, t) => { [392, 330, 262, 196].forEach((f, i) => tone(a, t + i * 0.2, { f0: f, dur: 0.3, type: 'triangle', vol: 0.1 })); },
  click: (a, t) => tone(a, t, { f0: 900, f1: 700, dur: 0.05, type: 'square', vol: 0.05 }),
};
export function sfx(name) { if (!SFX.on) return; const a = ctx(); if (!a || !P[name]) return; SFX.played++; P[name](a, a.currentTime + 0.01); }
