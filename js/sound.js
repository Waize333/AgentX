// All sound is made live with the Web Audio API: no audio files, nothing to license.
let ctx, out, room, on = false, frozen = false, timer, beat = 0, key = 0, servoGain;
const ROOTS = [0, 5, -2, 7, 3, -4], TUNE = [0, 7, 12, 7, 16, 12, 7, 14, 0, 7, 11, 7, 16, 11, 7, 12], hz = n => 220 * 2 ** (n / 12);
function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0; out.connect(comp); comp.connect(ctx.destination);
  const n = ctx.sampleRate * 1.1 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
  room = ctx.createConvolver(); room.buffer = ir; const w = ctx.createGain(); w.gain.value = .35; room.connect(w); w.connect(out);
  const m = ctx.createOscillator(), f = ctx.createBiquadFilter(); servoGain = ctx.createGain(); servoGain.gain.value = 0; m.type = 'sawtooth'; m.frequency.value = 118; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 5; m.connect(f); f.connect(servoGain); servoGain.connect(out); m.start(); // the little motor inside the camera
}
function note(f, { type = 'sine', at = 0, a = .004, len = .3, vol = .2, to } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); g.connect(room); o.start(t); o.stop(t + len + .05);
}
function noise(len, vol, from, to, type = 'bandpass', q = 1) {
  const t = ctx.currentTime, n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(out); g.connect(room); s.start(t);
}
const mallet = (n, v, at = 0) => { note(hz(n), { len: .55, vol: v, at }); note(hz(n) * 4, { len: .1, vol: v * .35, at }); };
const FX = {
  tick: () => noise(.03, .12, 3200, 1800),
  ok: () => { noise(.05, .3, 900, 300, 'lowpass'); mallet(12 + key, .13, .02); mallet(19 + key, .12, .1); },
  wait: () => { mallet(7 + key, .13); mallet(7 + key, .13, .22); },
  no: () => { noise(.12, .6, 1500, 120, 'lowpass'); note(110, { type: 'square', len: .16, vol: .09 }); note(82, { type: 'square', at: .17, len: .3, vol: .1 }); },
  stamp: () => { noise(.09, .8, 700, 90, 'lowpass'); note(80, { len: .12, vol: .5, to: 45 }); },
  shutter: () => { noise(.03, .35, 4200, 2600); setTimeout(() => ctx && noise(.04, .3, 3000, 1500), 70); },
  off: () => { note(330, { type: 'triangle', len: .9, vol: .25, to: 30 }); noise(.08, .6, 900, 100, 'lowpass'); },
  up: () => { note(60, { type: 'triangle', a: .3, len: .7, vol: .2, to: 330 }); mallet(12, .14, .6); },
};
function loop() { // a quiet wooden tune that moves to a new key in each workplace
  if (on && !frozen && !document.hidden) { const n = TUNE[beat % 16] + key; if (beat % 16 < 13 || Math.random() > .5) mallet(n, beat % 4 ? .035 : .055); if (beat % 8 === 0) note(hz(key - 24), { len: 1.6, vol: .13, a: .02 }); if (beat % 2) noise(.02, .025, 6000, 4000); beat++; }
  timer = setTimeout(loop, 235);
}
export const sound = {
  get on() { return on; },
  async set(v) { if (v && !ctx) build(); if (!ctx) return; on = v; clearTimeout(timer); if (v) { await ctx.resume(); loop(); } out.gain.setTargetAtTime(v ? .75 : 0, ctx.currentTime, .15); },
  fx(n) { if (on && ctx.state === 'running' && !document.hidden) FX[n](); },
  place(i) { key = ROOTS[i] ?? 0; },
  servo(speed) { if (ctx) servoGain.gain.setTargetAtTime(on && !frozen ? Math.min(.05, speed * 1.2) : 0, ctx.currentTime, .05); },
  freeze(v) { frozen = v; },
};
document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
