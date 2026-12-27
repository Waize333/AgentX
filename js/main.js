import { sound } from './sound.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const webgl = !!document.createElement('canvas').getContext('webgl2'); if (!webgl) root.classList.add('flat'); let off = false, paused = calm;
if (webgl && !calm) root.classList.add('gl'); // reserve the scroll space at once, so links land in the right place

/* sound */
const sb = $('#sound'); sb.onclick = async () => { const v = !sound.on; await sound.set(v); sb.setAttribute('aria-pressed', v); sb.textContent = 'Sound: ' + (v ? 'on' : 'off'); if (v) sound.fx('shutter'); };
document.addEventListener('click', e => { if (e.target.closest('summary,.tabs button,a.btn')) sound.fx('tick'); });
const pb = $('#pause'), setPause = () => { pb.textContent = paused ? 'Play motion' : 'Pause motion'; }; setPause(); pb.onclick = () => { paused = !paused; setPause(); };

/* 3D: loaded after the words, and only drawn while on screen */
const work = $('.work'), arts = $$('.logs article'), tabs = $$('.tabs button'), heroEl = $('.hero'); let heroScene, workScene, room = -1, entered = 0, shown = -1;
const STEP = 2.7, WALK = 1.05, HIT = 1.2; // seconds: one job, the walk to it, the verdict
const plan = t => { const step = Math.min(3, t / STEP | 0), k = t - step * STEP; return { step, walk: clamp(k / WALK), show: Math.max(0, k - HIT) }; };
if (webgl) import('./world.js').then(m => { try { heroScene = m.hero($('#c1')); if (!calm) workScene = m.rooms($('#c2'), plan); } catch (e) { root.classList.remove('gl'); console.error(e); } }).catch(() => root.classList.remove('gl'));
function enter(n) { room = n; entered = clock; shown = -1; arts.forEach((a, i) => a.classList.toggle('on', i === n)); $$('li', work).forEach(l => l.classList.remove('in')); tabs.forEach((b, i) => { b.setAttribute('aria-pressed', i === n); if (i === n) b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); }); sound.place(n); }
tabs.forEach((b, i) => b.onclick = () => { const r = work.getBoundingClientRect(); if (i === room) enter(i); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .5) / 6 - 64 / 6 }); });
let clock = 0, last = performance.now(), drawn = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; const stop = off || paused; if (!stop) clock += dt;
  const h = heroEl.getBoundingClientRect(); if (heroScene && h.bottom > 0) { if (!calm || !paused || drawn < 90 || now % 1000 < 20) { const m = heroScene.draw(clock || .001, dt || .016, stop && drawn > 2); sound.servo(m); drawn++; } } else sound.servo(0);
  if (root.classList.contains('gl')) {
    const w = work.getBoundingClientRect(); if (w.top < innerHeight && w.bottom > 0) {
      const n = Math.min(5, clamp(-(w.top - 64) / (w.height - innerHeight + 64)) * 6 | 0); if (n !== room) enter(n);
      const t = clock - entered, p = plan(t), k = p.show > 0 ? p.step : p.step - 1;
      while (shown < k) { const li = $$('li', arts[room])[++shown]; li.classList.add('in'); sound.fx(li.className.includes('no') ? 'no' : li.className.includes('wait') ? 'wait' : 'ok'); }
      workScene?.draw(room, t, clock, dt, stop);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* index beside the panels */
const idx = $$('.side li'); const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) idx.forEach((l, i) => l.classList.toggle('on', 'k' + i === e.target.id)); }), { rootMargin: '-45% 0px -50%' }); $$('.panels article').forEach(a => io.observe(a));

/* badge: a pass that runs out */
let ttl = 60; setInterval(() => { if (off || paused || document.hidden) return; ttl = ttl > 1 ? ttl - 1 : 60; $('#ttl').textContent = ttl; }, 1000);

/* rules */
const ask = $('#ask'), mx = $('#mx'), money = v => { const n = 5000 * 400 ** (v / 100); const u = 10 ** Math.floor(Math.log10(n)) / 2; return Math.round(n / u) * u; }; let prev = [];
function rules(e) {
  if (+ask.value > +mx.value) (e?.target === ask ? mx : ask).value = e?.target === ask ? ask.value : mx.value;
  const A = money(ask.value), M = money(mx.value), read = $('#r0').checked, pay = $('#r1').checked, del = $('#r2').checked; $('#askv').textContent = rs(A); $('#mxv').textContent = rs(M); ask.setAttribute('aria-valuetext', rs(A)); mx.setAttribute('aria-valuetext', rs(M)); ask.disabled = mx.disabled = !pay;
  const p = n => !pay || n > M ? 'Stopped' : n > A ? 'Held' : 'Allowed', L = [['Read invoice 2291', read ? 'Allowed' : 'Stopped'], ['Pay ' + rs(12000), p(12000)], ['Pay ' + rs(90000), p(90000)], ['Pay ' + rs(900000), p(900000)], ['Delete last year’s records', del ? 'Allowed' : 'Stopped']];
  $('#asks').innerHTML = L.map(([a, r], i) => `<li class="${r === 'Allowed' ? 'ok' : r === 'Held' ? 'wait' : 'no'}${prev.length && prev[i] !== r ? ' pop' : ''}"><span>${a}</span><em>${r === 'Held' ? 'Asks a person' : r}</em></li>`).join('');
  const ch = L.find(([, r], i) => prev.length && prev[i] !== r); if (ch) sound.fx({ Allowed: 'ok', Held: 'wait', Stopped: 'no' }[ch[1]]); prev = L.map(l => l[1]);
  $('#yaml').textContent = `version: 1\nroles:\n  finance_agent:\n    permissions:\n      - tool: invoices.read\n        allow: ${read}\n      - tool: payments.send\n        allow: ${pay}\n        currency: PKR\n        requires_approval_above: ${A}\n        max_amount: ${M}\n      - tool: records.delete\n        allow: ${del}`;
}
$('.rules fieldset').addEventListener('input', rules); rules();

/* guardrails: the scanner */
const uv = $('#uv'), inv = $('#inv'), uvr = $('#uvr'); let found = false;
uv.oninput = () => { inv.style.setProperty('--x', uv.value + '%'); const f = uv.value > 62; if (f !== found) { found = f; uvr.textContent = f ? 'Hidden order found. The payment is stopped and your team is told.' : 'Looks like a normal invoice.'; sound.fx(f ? 'no' : 'tick'); } };

/* approvals */
const st = $('#stamp'); const stamp = t => { st.textContent = t; st.classList.remove('in'); void st.offsetWidth; st.classList.add('in'); sound.fx('stamp'); };
$('#yes').onclick = () => stamp('Approved. The rules are checked again and the payment runs once, recorded under your name.'); $('#no').onclick = () => stamp('Refused. Nothing was paid, and your answer is on the record.');

/* privacy */
const luhn = s => { let t = 0; [...s.replace(/\D/g, '')].reverse().forEach((c, i) => { let d = +c; if (i % 2 && (d *= 2) > 9) d -= 9; t += d; }); return t % 10 === 0; };
const PII = [['EMAIL', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g], ['CNIC', /\b\d{5}-\d{7}-\d\b/g], ['CARD', /\b\d(?:[ -]?\d){12,18}\b/g, luhn], ['PHONE', /(?:\+92|0092|\b0)[ -]?3\d{2}[ -]?\d{7}\b/g]];
const msg = $('#msg'), out = $('#seen'); let had = 0;
function mask() {
  const hits = []; for (const [name, re, ok] of PII) for (const m of msg.value.matchAll(re)) if ((!ok || ok(m[0])) && !hits.some(h => m.index < h.e && m.index + m[0].length > h.s)) hits.push({ s: m.index, e: m.index + m[0].length, name, v: m[0] });
  hits.sort((a, b) => a.s - b.s); out.replaceChildren(); let i = 0; const ids = {}, count = {};
  for (const h of hits) { const k = h.name + h.v; ids[k] ??= count[h.name] = (count[h.name] || 0) + 1; const b = document.createElement('b'); b.textContent = `${h.name} ${ids[k]}`; out.append(msg.value.slice(i, h.s), b); i = h.e; }
  out.append(msg.value.slice(i)); if (hits.length > had) sound.fx('stamp'); had = hits.length;
}
msg.oninput = mask; mask();

/* the dashboard: a working model of the real one, with made-up data */
const CREW = [{ n: 'Payments agent', who: 'Ayesha, finance' }, { n: 'Lettings agent', who: 'Bilal, branch 4' }, { n: 'Purchasing agent', who: 'Hamza, operations' }, { n: 'Records agent', who: 'Sana, front desk' }].map(a => ({ ...a, on: true }));
const DEEDS = [[0, 'Pay a Rs 8,000 electricity bill', 'Allowed', 'Payments up to Rs 100,000'], [3, 'Read tomorrow’s appointments', 'Allowed', 'Read appointments'], [1, 'Book a flat viewing', 'Allowed', 'Manage viewings'], [2, 'Pay a new supplier Rs 1,200,000', 'Held', 'Above Rs 200,000, ask a person'], [3, 'Export the whole patient list', 'Stopped', 'Export is not on its list'], [2, 'Order 200 bearings', 'Allowed', 'Orders up to 500 units'], [1, 'Lower a rent by 2%', 'Allowed', 'Rent changes up to 3%'], [0, 'Change its own payment limit', 'Stopped', 'Not on its list'], [1, 'Return a Rs 500,000 deposit', 'Held', 'Above Rs 200,000, ask a person'], [3, 'Send an SMS reminder', 'Allowed', 'Reminders, phone number masked'], [2, 'Follow an order hidden in a PDF', 'Stopped', 'Guardrail: hidden instruction'], [0, 'Check an account balance', 'Allowed', 'Read balances'], [0, 'Transfer Rs 240,000', 'Held', 'Above Rs 200,000, ask a person'], [1, 'Send a rent quote', 'Allowed', 'Send quotes']];
const log = [], queue = []; let di = 0, uid = 0, filter = '', simT = 9 * 3600 + 720; const K = { Allowed: 'ok', Held: 'wait' }, tell = t => { $('#say').textContent = t; };
const row = (e, fresh) => { const li = document.createElement('li'); if (fresh) li.className = 'new'; li.innerHTML = `<details><summary><time>${e.t}</time><b>${e.d}</b><span>${CREW[e.a].n}</span><em class="${K[e.r] || 'no'}">${e.r}</em></summary><dl><dt>Working for</dt><dd>${CREW[e.a].who}</dd><dt>Rule</dt><dd>${e.y}</dd><dt>Entry</dt><dd>${e.id}, sealed to entry ${e.id - 1}</dd></dl></details>`; return li; };
function record(a, d, r, y) { simT += 7 + (uid * 13) % 40; const e = { id: 4180 + ++uid, a, d, r, y, t: [simT / 3600, simT / 60 % 60, simT % 60].map(v => String(v | 0).padStart(2, '0')).join(':') }; log.unshift(e); if (log.length > 60) log.pop(); for (const [l, max] of [[$('#feed'), 8], [$('#audit'), 60]]) { if (l.id === 'audit' && filter && filter !== r) continue; l.prepend(row(e, true)); while (l.children.length > max) l.lastChild.remove(); } return e; }
function deed() { for (let i = 0; i < DEEDS.length; i++) { const [a, d, r, y] = DEEDS[di++ % DEEDS.length]; if (!CREW[a].on || (r === 'Held' && (queue.length > 2 || queue.some(q => q.d === d)))) continue; const e = record(a, d, r, y); if (r === 'Held') queue.push(e); refresh(r === 'Held'); return; } }
const reqHTML = q => `<div class="req"><div><b>${q.d}</b><span>${CREW[q.a].n}, working for ${CREW[q.a].who}</span></div><div class="two"><button class="btn" type="button" data-ok="${q.id}" aria-label="Approve: ${q.d}">Approve</button><button class="btn line" type="button" data-deny="${q.id}" aria-label="Deny: ${q.d}">Deny</button></div></div>`;
function refresh(q = true) {
  const n = queue.length, live = CREW.filter(a => a.on).length; $('#hl').textContent = n ? `${n} ${n > 1 ? 'actions need' : 'action needs'} your approval` : live ? 'Your agents are protected' : 'All agents are suspended'; $('#n-appr').textContent = n || '';
  $('#sum').textContent = `${live} of ${CREW.length} agents working. ${log.filter(e => e.r === 'Stopped').length} actions stopped so far this morning.`;
  if (!q) return; $('#next').innerHTML = n ? reqHTML(queue[0]) : ''; $('#queue').innerHTML = n ? queue.map(reqHTML).join('') : '<p class="none">Nothing is waiting. The next big step will appear here.</p>';
  $('#crew').innerHTML = CREW.map((a, i) => `<li><div><b>${a.n}</b><span>Works for ${a.who}</span></div><em class="${a.on ? 'ok' : 'no'}">${a.on ? 'Active' : 'Suspended'}</em><button class="btn line" type="button" data-agent="${i}" aria-label="${a.on ? 'Suspend' : 'Bring back'} ${a.n}">${a.on ? 'Suspend' : 'Bring back'}</button></li>`).join('');
}
$('#con').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const id = +(b.dataset.ok || b.dataset.deny);
  if (id) { const i = queue.findIndex(q => q.id === id), q = queue.splice(i, 1)[0], ok = !!b.dataset.ok; record(q.a, q.d, ok ? 'Allowed' : 'Stopped', ok ? 'Approved by you, then checked again' : 'Denied by you'); refresh(); sound.fx('stamp'); tell(ok ? 'Approved and recorded.' : 'Denied and recorded.'); const next = $('.pane [role=tabpanel]:not([hidden]) .req button'); (next || $('.rail [aria-selected=true]')).focus({ preventScroll: true }); }
  else if (b.dataset.agent) { const i = +b.dataset.agent, a = CREW[i]; a.on = !a.on; if (!a.on) for (let k = queue.length; k--;) if (queue[k].a === i) queue.splice(k, 1); record(i, a.on ? 'Agent brought back' : 'Agent suspended', a.on ? 'Allowed' : 'Stopped', 'Decision made by you'); refresh(); sound.fx(a.on ? 'up' : 'off'); tell(`${a.n} ${a.on ? 'is active again' : 'is suspended'}.`); $(`[data-agent="${i}"]`).focus({ preventScroll: true }); }
  else if ('f' in b.dataset) { filter = b.dataset.f; $$('.flt button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#audit').replaceChildren(...log.filter(x => !filter || x.r === filter).map(x => row(x))); sound.fx('tick'); }
  else if (b.role === 'tab' || b.getAttribute('role') === 'tab') { $$('.rail [role=tab]').forEach(t => { const on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }); $('.pane').scrollTop = 0; sound.fx('tick'); }
});
$('.rail').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = $$('.rail [role=tab]'), n = t[(t.indexOf(document.activeElement) + d + t.length) % t.length]; n.click(); n.focus(); });
for (let i = 0; i < 7; i++) deed(); refresh(); $$('.feed .new').forEach(l => l.classList.remove('new'));
let seeing = false; new IntersectionObserver(([e]) => { seeing = e.isIntersecting; }, { threshold: .15 }).observe($('#con'));
setInterval(() => { if (!seeing || off || paused || document.hidden || $('#con').matches(':focus-within') && $('.feed [open]')) return; deed(); sound.fx({ Allowed: 'tick', Held: 'wait', Stopped: 'no' }[log[0].r]); }, 2400);

/* a plan button fills in the form */
document.addEventListener('click', e => { const p = e.target.closest('[data-plan]'); if (p) $('#plan').value = p.dataset.plan; });

/* audit log: a real SHA-256 chain */
const ROWS = [['Return tenant deposit', 45000], ['Pay clinic supplier', 38000], ['Refund an order', 3200], ['Order spare parts', 61000]], chain = $('#chain'), cr = $('#chainr'), undo = $('#undo');
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
chain.innerHTML = ROWS.map(([n, v], i) => `<li><label for="amt${i}">${n}</label><input id="amt${i}" inputmode="numeric" maxlength="9" autocomplete="off" value="${v}"><span></span></li>`).join('');
const cells = $$('input', chain); let sealed, broken = false, run = 0;
async function verify() {
  const me = ++run, now = []; let p = 'start'; for (let i = 0; i < ROWS.length; i++) now.push(p = await hash(`${p}|${ROWS[i][0]}|${cells[i].value.trim()}`)); if (me !== run) return; sealed ??= now; const bad = now.findIndex((h, i) => h !== sealed[i]);
  $$('li', chain).forEach((l, i) => { l.classList.toggle('bad', bad >= 0 && i >= bad); $('span', l).textContent = 'Seal ' + now[i].slice(0, 5); });
  cr.textContent = bad < 0 ? 'All seals match. Nobody has touched this log.' : `Tampering found. The seals break at “${ROWS[bad][0]}”.`; undo.classList.toggle('on', bad >= 0); if (bad >= 0 && !broken) sound.fx('no'); broken = bad >= 0;
}
if (globalThis.crypto?.subtle) { chain.oninput = verify; verify(); } else cr.textContent = 'This example needs a secure (https) connection.';
undo.onclick = () => { cells.forEach((c, i) => c.value = ROWS[i][1]); verify(); cells[0].focus(); };

/* the switch stops this page's agent too */
const kill = $('#kill'); kill.onclick = () => { off = !off; kill.setAttribute('aria-pressed', off); $('span', kill).textContent = off ? 'Switch back on' : 'Switch off'; $('#offs').textContent = off ? 'The agent is suspended, and so is everything moving on this page.' : 'The agent is running.'; sound.fx(off ? 'off' : 'up'); sound.freeze(off); };

/* the badge fills in as you type */
for (const [f, t, d] of [['agent', 'b-agent', 'Not assigned yet'], ['org', 'b-org', 'Your company'], ['name', 'b-name', 'You']]) $('#' + f).addEventListener('input', e => { $('#' + t).textContent = e.target.value.trim() || d; });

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
    form.reset(); say(j.confirmed ? 'Thank you. We have your request, and a confirmation is on its way to your inbox.' : 'Thank you. We have your request and will reply by email.'); sound.fx('ok');
  } catch {
    say('That didn’t send. Please email us instead: ', 1); const a = document.createElement('a'); a.textContent = MAIL;
    a.href = `mailto:${MAIL}?subject=${encodeURIComponent('AgentX pilot')}&body=${encodeURIComponent(`${d.name}\n${d.org}\n${d.industry}\nPlan: ${d.plan}\n\n${d.agent}`)}`; note.append(a);
  }
  b.disabled = false;
};
