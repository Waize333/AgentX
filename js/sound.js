// The whole score is made live with the Web Audio API: no audio files, nothing to license.
let ctx, out, verb, drone, timer, on = false, frozen = false;
const SCALE = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392];

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();
  out = ctx.createGain(); out.gain.value = 0;
  out.connect(comp).connect(ctx.destination);
  // a long concrete-hall echo
  const n = ctx.sampleRate * 3.6, ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  verb = ctx.createConvolver(); verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = .5; verb.connect(wet).connect(out);
  // low, slow hum
  const g = ctx.createGain(); g.gain.value = .15;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; f.Q.value = 3;
  for (const [hz, type, v] of [[73.42, 'sawtooth', .5], [73.9, 'sawtooth', .5], [110.3, 'triangle', .5], [36.71, 'sine', 1]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = hz; og.gain.value = v; o.connect(og).connect(f); o.start();
  }
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = 60; lfo.connect(lg).connect(f.frequency); lfo.start();
  f.connect(g); g.connect(out); g.connect(verb);
  drone = { f, g };
}
function tone(hz, { type = 'sine', at = 0, a = .005, len = .4, vol = .2, to, wet = true } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(hz, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(out); if (wet) g.connect(verb); o.start(t); o.stop(t + len + .05);
}
function noise({ len = .3, vol = .2, from = 800, to = 200, q = 1, type = 'bandpass' } = {}) {
  const t = ctx.currentTime, n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g); g.connect(out); g.connect(verb); s.start(t);
}
const FX = {
  tick: () => tone(1900, { len: .05, vol: .05, wet: false }),
  message: () => { tone(620, { len: .12, vol: .1 }); tone(930, { at: .07, len: .16, vol: .08 }); },
  danger: () => { tone(98, { type: 'sawtooth', len: 1.4, vol: .16, a: .3 }); tone(103.8, { type: 'sawtooth', len: 1.4, vol: .16, a: .3 }); },
  loss: () => { tone(330, { type: 'triangle', len: 1.6, vol: .22, to: 55 }); noise({ len: .9, vol: .1, from: 1400, to: 90 }); },
  rewind: () => { noise({ len: .9, vol: .22, from: 300, to: 5200, q: 6 }); tone(180, { type: 'square', len: .8, vol: .03, to: 1500 }); },
  block: () => { tone(95, { len: .9, vol: .9, to: 30 }); noise({ len: .22, vol: .5, from: 2600, to: 120, type: 'lowpass' }); tone(311, { type: 'triangle', len: 1.8, vol: .07 }); },
  gate: (i = 0) => { tone(70, { len: .5, vol: .4, to: 38 }); tone(SCALE[i % 8] * 2, { len: 2.2, vol: .13 }); tone(SCALE[i % 8] * 3, { len: 1.4, vol: .05, at: .03 }); },
  wait: () => { tone(440, { len: .5, vol: .06 }); tone(440, { at: .5, len: .5, vol: .06 }); },
  pass: () => { tone(587, { len: .5, vol: .1 }); tone(880, { at: .09, len: .8, vol: .1 }); },
  down: () => { tone(220, { type: 'sawtooth', len: 1.5, vol: .2, to: 24 }); noise({ len: .3, vol: .4, from: 1500, to: 80, type: 'lowpass' }); },
  up: () => { tone(40, { type: 'sawtooth', len: 1.2, vol: .14, a: .8, to: 220 }); tone(587, { at: 1, len: 1.2, vol: .1 }); },
};
function drift() { // a sparse note now and then
  if (on && !frozen && !document.hidden) { const hz = SCALE[Math.random() * 8 | 0]; tone(hz * 2, { len: 4.5, vol: .045, a: .02 }); if (Math.random() > .5) tone(hz * 3, { at: .35, len: 4, vol: .022 }); }
  timer = setTimeout(drift, 3800 + Math.random() * 5200);
}
const level = v => { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, .35); };
export const sound = {
  get on() { return on; },
  async set(v) {
    if (v && !ctx) build();
    if (!ctx) return;
    on = v;
    if (v) { await ctx.resume(); level(.6); clearTimeout(timer); drift(); } else { level(0); clearTimeout(timer); }
  },
  fx(name, n) { if (on && ctx.state === 'running' && !document.hidden) FX[name](n); },
  tension(v) { if (ctx && !frozen) drone.f.frequency.setTargetAtTime(130 + v * 420, ctx.currentTime, .6); },
  freeze(v) { frozen = v; if (ctx) drone.g.gain.setTargetAtTime(v ? 0 : .15, ctx.currentTime, v ? .5 : .8); },
};
document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
