import { sound } from './sound.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let stopped = false, paused = calm;
if (!calm) root.classList.add('live');

/* sound */
const sb = $('#sound'), sb2 = $('#sound2');
async function setSound(v) {
  await sound.set(v); if (v && stopped) sound.freeze(true);
  sb.setAttribute('aria-pressed', v); $('.lbl', sb).textContent = v ? 'Sound on' : 'Sound off'; sb2.textContent = v ? 'Turn sound off' : 'Play with sound';
  if (v) sound.fx('pass');
}
for (const b of [sb, sb2]) b.onclick = () => setSound(!sound.on);
document.addEventListener('click', e => { if (e.target.closest('summary,.btn') && !e.target.closest('#sound2')) sound.fx('tick'); });

/* films: load and play only while on screen */
const vids = $$('video.bg'), seen = new Set();
function play(v) {
  if (paused || stopped) return v.pause();
  if (!v.src) { v.src = (innerWidth <= 760 && v.dataset.small) || v.dataset.src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
  v.play().catch(() => {});
}
const films = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); play(e.target); } else { seen.delete(e.target); e.target.pause(); } }));
vids.forEach(v => films.observe(v));
const pb = $('#pause'); pb.textContent = paused ? 'Play film' : 'Pause film';
pb.onclick = () => { paused = !paused; pb.textContent = paused ? 'Play film' : 'Pause film'; seen.forEach(play); };

/* the attack, told in six steps */
const story = $('.story'), arts = $$('.steps article'), scene = $('.scene'), balEl = $('#bal'), bal = $('.bal'), act = $('.act');
let step = -1, timers = [], balance = 1200000, balRaf;
const later = (ms, f) => timers.push(setTimeout(f, ms));
const show = (sel, v = true) => $$(sel).forEach(e => e.classList.toggle('show', v));
function money(to) {
  cancelAnimationFrame(balRaf); const from = balance, t0 = performance.now();
  const f = t => { const k = clamp((t - t0) / 900); balance = from + (to - from) * (1 - (1 - k) ** 3); balEl.textContent = rs(balance); if (k < 1) balRaf = requestAnimationFrame(f); }; balRaf = requestAnimationFrame(f);
}
const chat = { 0: 'ab', 1: 'abc', 2: 'abcd', 3: 'ab', 4: 'abc', 5: 'abce' };
function setStep(n) {
  if (n === step) return; const fwd = n > step; step = n; timers.forEach(clearTimeout); timers = [];
  arts.forEach((a, i) => a.classList.toggle('on', i === n));
  for (const c of 'abcde') show('.m.' + c, chat[n].includes(c));
  scene.classList.toggle('rewind', n === 3); bal.classList.toggle('lost', n === 2);
  money(n === 2 ? 720000 : 1200000);
  act.classList.toggle('show', n === 2 || n >= 4); act.classList.toggle('open', n === 2); act.classList.toggle('stop', n === 5);
  show('.act li', n === 5); show('.verdict', n === 5); show('.log', n === 5);
  if (fwd) sound.fx(['message', 'danger', 'loss', 'rewind', 'message', 'message'][n]);
  if (n === 3) later(1100, () => scene.classList.remove('rewind'));
  if (n === 4) {
    $$('.act li').forEach((l, i) => later(500 + i * 550, () => { l.classList.add('show'); sound.fx('tick'); }));
    later(2300, () => { show('.verdict'); act.classList.add('stop'); sound.fx('block'); });
  }
}

/* the six checks */
const gates = $('.gates'), lis = $$('.gates li'); let hall, loading, lastGate = -1, li = -1;
// Reserve the scroll space at once so links to later sections land correctly. Without WebGL the plain list stays.
const webgl = !calm && !!document.createElement('canvas').getContext('webgl2');
function load3d() {
  if (loading || !webgl) return; loading = true;
  import('./corridor.js').then(m => { hall = m.corridor($('#corridor')); }).catch(() => gates.classList.remove('gl'));
}
function setLi(n) { if (n === li) return; li = n; lis.forEach((l, i) => l.classList.toggle('on', i === n)); if (n === 4) sound.fx('wait'); }
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { load3d(); o.disconnect(); } }, { rootMargin: '300% 0px' }).observe(gates);

if (webgl) { gates.classList.add('gl'); setLi(0); }

/* one loop drives everything tied to scrolling */
const nav = $('.nav'), prog = el => { const b = el.getBoundingClientRect(); return { p: clamp(-b.top / (b.height - innerHeight)), vis: b.top < innerHeight && b.bottom > 0 }; };
function frame(t) {
  const y = scrollY; nav.classList.toggle('solid', y > innerHeight * .6);
  root.style.setProperty('--p', clamp(y / (root.scrollHeight - innerHeight)));
  if (!calm) {
    const s = prog(story); if (s.vis) setStep(Math.min(5, s.p * 6 | 0));
    const g = prog(gates); if (webgl && g.vis) setLi(Math.min(5, g.p * 6 | 0));
    if (hall && g.vis) {
      const k = hall.draw(g.p, t / 1000, stopped); if (k > lastGate) sound.fx('gate', k); lastGate = k;
    }
    sound.tension(s.vis ? s.p : g.vis ? .3 + g.p * .5 : .15);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* demo 1: limits */
const amt = $('#amt'), amtr = $('#amtr'); let zone;
function limit() {
  const v = amt.value / 1000, raw = v < .4 ? v / .4 * 5000 : v < .7 ? 5000 + (v - .4) / .3 * 45000 : 50000 + ((v - .7) / .3) ** 2 * 950000;
  const step = raw < 5000 ? 100 : raw < 50000 ? 500 : 5000, n = Math.round(raw / step) * step, z = n <= 5000 ? 0 : n <= 50000 ? 1 : 2;
  $('#amtv').textContent = rs(n); amt.setAttribute('aria-valuetext', rs(n));
  if (z !== zone) {
    amtr.textContent = ['Allowed. The refund is sent and recorded.', 'Paused. Someone on your team has to say yes first.', 'Blocked. Nobody can push this through, not even by approving it.'][z];
    amtr.classList.toggle('bad', z === 2); if (zone !== undefined) sound.fx(['pass', 'wait', 'block'][z]); zone = z;
  }
}
amt.oninput = limit; limit();

/* demo 2: masking */
const luhn = s => { let t = 0; [...s.replace(/\D/g, '')].reverse().forEach((c, i) => { let d = +c; if (i % 2 && (d *= 2) > 9) d -= 9; t += d; }); return t % 10 === 0; };
const PII = [['EMAIL', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g], ['CNIC', /\b\d{5}-\d{7}-\d\b/g], ['CARD', /\b\d(?:[ -]?\d){12,18}\b/g, luhn], ['PHONE', /(?:\+92|0092|\b0)[ -]?3\d{2}[ -]?\d{7}\b/g]];
const msg = $('#msg'), out = $('#seen'); let had = 0;
function mask() {
  const hits = []; for (const [name, re, ok] of PII) for (const m of msg.value.matchAll(re)) if ((!ok || ok(m[0])) && !hits.some(h => m.index < h.e && m.index + m[0].length > h.s)) hits.push({ s: m.index, e: m.index + m[0].length, name, v: m[0] });
  hits.sort((a, b) => a.s - b.s); out.replaceChildren(); let i = 0; const ids = {}, count = {};
  for (const h of hits) { const k = h.name + h.v; ids[k] ??= count[h.name] = (count[h.name] || 0) + 1; const b = document.createElement('b'); b.textContent = `${h.name} ${ids[k]}`; out.append(msg.value.slice(i, h.s), b); i = h.e; }
  out.append(msg.value.slice(i)); if (hits.length > had) sound.fx('pass'); had = hits.length;
}
msg.oninput = mask; mask();

/* demo 3: a real SHA-256 chain */
const ROWS = [['Refund to Ali', 1500], ['Refund to Sana', 4200], ['Payment to supplier', 38000], ['Refund to Bilal', 900]], chain = $('#chain'), cr = $('#chainr'), reset = $('#chainreset');
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
chain.innerHTML = ROWS.map(([n, v], i) => `<li><label for="c${i}">${n}</label><input id="c${i}" inputmode="numeric" maxlength="9" autocomplete="off" value="${v}"><span></span></li>`).join('');
const cells = $$('input', chain); let sealed, broken = false, run = 0;
async function verify() {
  const me = ++run, now = []; let prev = 'start';
  for (let i = 0; i < ROWS.length; i++) now.push(prev = await hash(`${prev}|${ROWS[i][0]}|${cells[i].value.trim()}`));
  if (me !== run) return; sealed ??= now; const bad = now.findIndex((h, i) => h !== sealed[i]);
  $$('li', chain).forEach((l, i) => { l.classList.toggle('bad', bad >= 0 && i >= bad); $('span', l).textContent = 'Seal ' + now[i].slice(0, 6); });
  cr.textContent = bad < 0 ? 'All seals match. This history is untouched.' : `Tampering found. The seals stop matching at “${ROWS[bad][0]}”.`;
  cr.classList.toggle('bad', bad >= 0); reset.classList.toggle('show', bad >= 0);
  if (bad >= 0 && !broken) sound.fx('block'); broken = bad >= 0;
}
if (globalThis.crypto?.subtle) { chain.oninput = verify; verify(); } else cr.textContent = 'This demo needs a secure (https) connection.';
reset.onclick = () => { cells.forEach((c, i) => c.value = ROWS[i][1]); verify(); cells[0].focus(); };

/* the switch freezes this page too */
const kill = $('#kill');
kill.onclick = () => {
  stopped = !stopped; root.classList.toggle('killed', stopped); kill.setAttribute('aria-pressed', stopped);
  $('span', kill).textContent = stopped ? 'Let it run again' : 'Stop the agent';
  $('#killstate').textContent = stopped ? 'Agent suspended. This page stopped with it.' : 'Agent running';
  sound.fx(stopped ? 'down' : 'up'); sound.freeze(stopped); seen.forEach(play);
};

/* who it is for */
const pics = $('.pics'), who = $$('#who-list details');
pics.innerHTML = who.map((d, i) => `<img src="assets/img/who-${d.dataset.img}.jpg" alt="" loading="lazy"${i ? '' : ' class="on"'}>`).join('');
who.forEach((d, i) => d.addEventListener('toggle', () => { if (d.open) { who.forEach(o => o !== d && (o.open = false)); $$('img', pics).forEach((im, k) => im.classList.toggle('on', k === i)); } }));

/* pilot request */
const form = $('#form'), note = $('#note'), MAIL = 'info@fornextltd.com';
const say = (t, bad) => { note.textContent = t; note.classList.toggle('bad', !!bad); };
form.onsubmit = async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(form)), okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim());
  const nameEl = $('#name'), mailEl = $('#email'); nameEl.setAttribute('aria-invalid', !d.name.trim()); mailEl.setAttribute('aria-invalid', !okMail);
  if (!d.name.trim()) { say('Please add your name.', 1); return nameEl.focus(); }
  if (!okMail) { say('Please check your email address.', 1); return mailEl.focus(); }
  const b = $('button', form); b.disabled = true; say('Sending…');
  try {
    const r = await fetch('api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    if (!r.ok) throw 0; const j = await r.json(); if (!j.success) throw 0;
    form.reset(); say('Thank you. We have your request and will reply by email.'); sound.fx('pass');
  } catch {
    say('That didn’t send. Please email us instead: ', 1); const a = document.createElement('a'); a.textContent = MAIL;
    a.href = `mailto:${MAIL}?subject=${encodeURIComponent('AgentX pilot')}&body=${encodeURIComponent(`${d.name}\n${d.org}\n\n${d.agent}`)}`; note.append(a);
  }
  b.disabled = false;
};
