// Emberfall Vale — synthesised WebAudio: gentle pad chords, birdsong,
// footsteps, chimes and swings. No audio files, no network.
'use strict';
const AudioSys = (() => {
 let ctx = null, master = null, padTimer = 0, chordIdx = 0;
 const CHORDS = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]];
 function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
   ctx = new (window.AudioContext || window.webkitAudioContext)();
   master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch (e) { return false; }
  return true;
 }
 function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (type === 'square' || type === 'sawtooth') {
   const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1350;
   o.connect(lp); lp.connect(g);
  } else o.connect(g);
  g.connect(master); o.start(t); o.stop(t + dur + 0.05);
 }
 function noise(dur, vol, filterFreq, delay) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0);
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 900;
  const g = ctx.createGain(); g.gain.value = vol || 0.1;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
 }
 return {
  unlock() { ensure(); },
  update(dt, daytime) {
   if (!ctx) return;
   padTimer -= dt;
   if (padTimer <= 0) {
    padTimer = 7;
    const chord = CHORDS[chordIdx++ % CHORDS.length];
    for (const f of chord) tone(f, 7.5, 'triangle', daytime ? 0.028 : 0.02);
    tone(chord[0] / 2, 7.5, 'sine', 0.035);
   }
   if (daytime && Math.random() < dt * 0.25) { // distant birdsong
    const base = 2200 + Math.random() * 1400;
    tone(base, 0.14, 'sine', 0.02, base * 1.25);
    tone(base * 1.1, 0.12, 'sine', 0.016, base * 0.9, 0.17);
   }
  },
  step() { noise(0.07, 0.05, 500 + Math.random() * 300); },
  splash() { noise(0.25, 0.07, 700); },
  swing() { noise(0.16, 0.09, 1800); },
  hit() { tone(180, 0.15, 'square', 0.07, 90); noise(0.1, 0.08, 600); },
  hurt() { tone(320, 0.25, 'sawtooth', 0.06, 160); },
  pickup() { tone(880, 0.18, 'sine', 0.1); tone(1318, 0.3, 'sine', 0.09, null, 0.09); },
  coin() { tone(1568, 0.12, 'square', 0.04); tone(2093, 0.22, 'square', 0.035, null, 0.07); },
  quest() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.13)); },
  beacon() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.9, 'sine', 0.09, null, i * 0.16)); },
  neigh() { tone(620, 0.35, 'sawtooth', 0.045, 380); tone(840, 0.3, 'sawtooth', 0.03, 520, 0.08); },
  bell() { tone(1175, 1.6, 'sine', 0.09); tone(1760, 1.1, 'sine', 0.04); },
  pop() { tone(500, 0.1, 'sine', 0.08, 900); },
  chest() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, 'triangle', 0.09, null, i * 0.08)); },
  waystone() { [440, 659, 880].forEach((f, i) => tone(f, 0.95, 'sine', 0.08, null, i * 0.11)); },
  whistle() { tone(1100, 0.14, 'sine', 0.07, 1650); tone(1400, 0.18, 'sine', 0.06, 1950, 0.16); },
  travel() { noise(0.35, 0.06, 1100); [659, 988, 1319].forEach((f, i) => tone(f, 0.5, 'sine', 0.07, null, 0.08 + i * 0.09)); },
 };
})();
