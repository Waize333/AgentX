// Everything three-dimensional: the hero camera and the six workplaces. All shapes are built here in code.
import * as T from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const { PI, sin, cos, min, max, abs, random } = Math;
const mats = new Map(), geos = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: .82, ...o })); return mats.get(k); };
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const tone = (hex, l, s = 0) => { const c = new T.Color(hex), h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, min(1, max(0, h.s + s)), min(1, max(0, h.l + l))).getHexString(); };
function put(g, m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; }
const box = (g, c, w, h, d, x, y, z, ry, r = .05) => put(g, new T.Mesh(geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, min(r, w / 2.01, h / 2.01, d / 2.01))), mat(c)), x, y + h / 2, z, ry);
const cyl = (g, c, r1, r2, h, x, y, z, n = 32) => put(g, new T.Mesh(geo(`c${r1},${r2},${h},${n}`, () => new T.CylinderGeometry(r1, r2, h, n)), mat(c)), x, y + h / 2, z);
const ball = (g, c, r, x, y, z) => put(g, new T.Mesh(geo(`s${r}`, () => new T.SphereGeometry(r, 32, 24)), mat(c)), x, y, z);

/* ---------- people ---------- */
function figure(c, badge) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const pts = [[0, 0], [.36, 0], [.4, .06], [.37, .5], [.25, 1.02], [.12, 1.16], [0, 1.18]].map(p => new T.Vector2(...p));
  put(body, new T.Mesh(geo('body', () => new T.LatheGeometry(new T.SplineCurve(pts).getPoints(40), 40)), mat(c)), 0, 0, 0);
  const head = new T.Group(); head.position.y = 1.43; body.add(head); ball(head, c, .3, 0, 0, 0);
  if (badge) {
    const v = new T.Mesh(geo('visor', () => new T.SphereGeometry(.305, 32, 12, PI * .22, PI * .56, PI * .38, PI * .2)), mat('#0b0b0b', { roughness: .25 })); head.add(v);
    box(body, '#0b0b0b', .035, .42, .02, -.09, .62, .29).rotation.set(-.28, 0, .2); box(body, '#0b0b0b', .035, .42, .02, .09, .62, .29).rotation.set(-.28, 0, -.2);
    const b = box(body, '#ffffff', .24, .3, .03, 0, .33, .39, 0, .03); b.rotation.x = -.1; box(body, '#0b0b0b', .12, .1, .02, 0, .46, .402, 0, .01);
  }
  g.userData = { body, head }; return g;
}
/* ---------- the security camera ---------- */
function cctv(shell, dark) {
  const g = new T.Group(), yaw = new T.Group(), pitch = new T.Group(); g.add(yaw); yaw.add(pitch);
  const body = put(pitch, new T.Mesh(new RoundedBoxGeometry(1.5, 1.3, 3, 6, .3), mat(shell, { roughness: .5 })), 0, 0, .3);
  const hood = put(pitch, new T.Mesh(new RoundedBoxGeometry(1.86, .16, 3.7, 4, .08), mat(shell, { roughness: .5 })), 0, .78, .62);
  const face = put(pitch, new T.Mesh(new RoundedBoxGeometry(1.36, 1.14, .2, 5, .1), mat(dark, { roughness: .35 })), 0, -.02, 1.8);
  const ring = new T.Mesh(new T.CylinderGeometry(.47, .52, .34, 48), mat('#1c1c1c', { roughness: .3, metalness: .4 })); ring.rotation.x = PI / 2; ring.position.set(0, 0, 1.98); ring.castShadow = true; pitch.add(ring);
  const glass = new T.Mesh(new T.SphereGeometry(.42, 40, 24, 0, PI * 2, 0, PI / 2.6), new T.MeshPhysicalMaterial({ color: '#04070c', roughness: .06, metalness: .2, clearcoat: 1, clearcoatRoughness: .04 })); glass.rotation.x = PI / 2; glass.position.set(0, 0, 1.92); pitch.add(glass);
  for (const [r, y, x, o] of [[.09, .12, -.13, .9], [.04, -.1, .13, .6]]) { const s = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o })); s.position.set(x, y, 2.335 - abs(x) * .12); pitch.add(s); }
  const led = new T.Mesh(new T.SphereGeometry(.055, 16, 12), new T.MeshBasicMaterial({ color: '#ff2a1a' })); led.position.set(.52, -.42, 1.91); pitch.add(led);
  g.userData = { yaw, pitch, led, parts: [body, hood, face] }; return g;
}
const _v = new T.Vector3();
function aim(cam, target, k) { // turn a cctv towards a world point, smoothly
  const { yaw, pitch } = cam.userData; cam.worldToLocal(_v.copy(target));
  const y = Math.atan2(_v.x, _v.z), p = Math.atan2(-_v.y, Math.hypot(_v.x, _v.z)); const dy = (y - yaw.rotation.y) * k, dp = (p - pitch.rotation.x) * k;
  yaw.rotation.y += dy; pitch.rotation.x += dp; return abs(dy) + abs(dp);
}
function stage(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping;
  let W = 0, H = 0; const size = f => { const b = canvas.getBoundingClientRect(); if (!b.width || (b.width === W && b.height === H)) return; W = b.width; H = b.height; r.setPixelRatio(min(devicePixelRatio, W < 760 ? 1.6 : 2)); r.setSize(W, H, false); f(W, H); };
  return { r, size };
}
function sun(scene, x, y, z, s, res = 2048) {
  const l = new T.DirectionalLight('#fff', 2.3); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(res, res); l.shadow.radius = 5; l.shadow.bias = -.0004; l.shadow.normalBias = .03;
  Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 60 }); scene.add(l, l.target); return l;
}

/* ================= hero ================= */
export function hero(canvas) {
  const { r, size } = stage(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 100), Y = '#ffc914';
  scene.add(new T.HemisphereLight('#fff', '#ffd95a', 1.55)); const s = sun(scene, 5, 13, 12, 13); s.target.position.set(1, 1, 0);
  const wall = new T.Mesh(new T.PlaneGeometry(90, 50), new T.ShadowMaterial({ opacity: .2 })); wall.position.z = -2.2; wall.receiveShadow = true; scene.add(wall);
  const floor = new T.Mesh(new T.PlaneGeometry(90, 30), new T.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  const eye = cctv('#fbfbf8', '#0b0b0b'); eye.scale.setScalar(1.18); scene.add(eye);
  const arm = new T.Group(); eye.add(arm); const plate = cyl(arm, '#fbfbf8', .62, .62, .22, 0, 0, 0); plate.rotation.x = PI / 2; plate.position.set(0, -.05, -1.76); const rod = cyl(arm, '#0b0b0b', .17, .17, 1.9, 0, 0, 0); rod.rotation.x = PI / 2; rod.position.set(0, -.05, -.85);
  const a = figure('#fbfbf8', true); a.scale.setScalar(1.15); scene.add(a); let lx = 0, small = false, w = 0, h = 0;
  const ptr = { x: 0, y: 0, t: -9 }, target = new T.Vector3(0, 1, 6), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -5.5), hit = new T.Vector3();
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; ptr.t = performance.now() / 1000; }, { passive: true });
  function layout(W, H) {
    w = W; h = H; small = W < 760; cam.aspect = W / H; cam.fov = small ? 34 : 26; cam.position.set(0, 3.6, 21); cam.lookAt(0, 3.6, 0); cam.updateProjectionMatrix();
    const half = 21 * Math.tan(cam.fov * PI / 360) * cam.aspect; eye.position.set(small ? half * .3 : half * .47, small ? 6.6 : 5.5, 0); eye.scale.setScalar(small ? .82 : 1.18); eye.userData.half = half;
    a.scale.setScalar(small ? .85 : 1.15); floor.position.y = small ? 3.1 : -.6; wall.position.y = floor.position.y + 25; // on phones the agent stands above the words
  }
  return { draw(time, dt, stopped) {
    size(layout); const half = eye.userData.half, live = !stopped, t = time * .33;
    // the agent paces, stops, looks up at the camera
    const x = small ? half * (.05 + .6 * sin(t)) : half * (.5 + .36 * sin(t)), vx = live ? cos(t) : 0; if (live) lx = x; const walk = abs(vx) > .35 ? 1 : 0;
    a.position.set(lx, floor.position.y + (walk && live ? abs(sin(time * 7)) * .09 : 0), 2.6); const face = walk ? (vx > 0 ? PI / 2.4 : -PI / 2.4) : 0; a.rotation.y += (face - a.rotation.y) * min(1, dt * 6); a.rotation.z = walk && live ? sin(time * 7) * .05 : 0;
    a.userData.head.rotation.x += ((walk ? 0 : -.35) - a.userData.head.rotation.x) * min(1, dt * 5);
    if (time - ptr.t < 2.5) { ray.setFromCamera(ptr, cam); if (ray.ray.intersectPlane(plane, hit)) target.copy(hit); } else target.set(lx, floor.position.y + 1, 5);
    const moved = live ? aim(eye, target, min(1, dt * 4)) : 0; eye.userData.led.visible = live && time % 1.6 < 1;
    r.render(scene, cam); return moved;
  } };
}

/* ================= six workplaces ================= */
export const HUES = ['#5fd0b0', '#6fb0ff', '#ff8c63', '#ff9ccb', '#c6de3f', '#ffab2e'];
const R = [
  (g, c) => { // hospital
    for (const z of [-3.6, .2]) { box(g, c(.14), 3.3, .3, 1.7, -5.2, .55, z); box(g, c(.26), 3.1, .26, 1.55, -5.2, .85, z, 0, .12); box(g, c(.34), .8, .24, 1.1, -6.2, 1.1, z, 0, .12); box(g, c(-.12), .14, 1.5, 1.7, -6.9, .1, z); for (const x of [-6.6, -3.8]) for (const d of [-.7, .7]) cyl(g, c(-.25), .06, .06, .55, x, 0, z + d); cyl(g, c(-.2), .04, .04, 2.7, -3.2, 0, z - .9); box(g, c(.3), .34, .55, .16, -3.2, 2.1, z - .9); }
    box(g, c(.1), .08, 2.7, 2.2, -6.95, 1.9, -1.7); 
    box(g, c(.1), 4, 1.15, 1, 1.6, 0, -4.4); box(g, c(.28), 4.2, .12, 1.2, 1.6, 1.15, -4.4); screen(g, c, 1, 1.27, -4.4); 
    box(g, c(.18), 2.2, 3.1, .7, 5.7, 0, -4.9); box(g, c(-.18), .5, .15, .05, 5.7, 2.1, -4.53); box(g, c(-.18), .15, .5, .05, 5.7, 1.92, -4.53); box(g, c(-.1), .03, 2.8, .04, 5.7, .15, -4.54, 0, .01);
    for (let i = 0; i < 4; i++) box(g, c(i % 2 ? .06 : .16), 1.4, .72, 1, 6.2, i * .76, .6); box(g, c(.2), .9, .1, .9, 1.4, .7, 2.6); cyl(g, c(-.15), .06, .06, .7, 1.4, 0, 2.6);
  },
  (g, c) => { // bank
    const v = cyl(g, c(.16), 2.05, 2.05, .5, 0, 0, 0, 64); v.rotation.x = PI / 2; v.position.set(4.6, 2.5, -5.1); const v2 = cyl(g, c(.02), 1.6, 1.6, .3, 0, 0, 0, 64); v2.rotation.x = PI / 2; v2.position.set(4.6, 2.5, -4.75);
    for (let i = 0; i < 3; i++) { const s = cyl(g, c(-.3), .08, .08, 1.9, 0, 0, 0); s.position.set(4.6, 2.5, -4.45); s.rotation.z = i * PI / 3; } const hub = cyl(g, c(-.3), .26, .26, .3, 0, 0, 0); hub.rotation.x = PI / 2; hub.position.set(4.6, 2.5, -4.42);
    for (let i = 0; i < 12; i++) { const b = cyl(g, c(-.18), .12, .12, .14, 0, 0, 0); b.rotation.x = PI / 2; b.position.set(4.6 + cos(i * PI / 6) * 1.82, 2.5 + sin(i * PI / 6) * 1.82, -4.8); }
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { box(g, c((x * 7 + y * 3) % 3 ? .12 : .2), .74, .62, .3, -6.3 + x * .8, .3 + y * .69, -5.2, 0, .03); box(g, c(-.25), .12, .05, .05, -6.3 + x * .8, .55 + y * .69, -5.03, 0, .01); }
    box(g, c(.08), 1.1, 1.3, 6.2, -5.6, 0, 0); box(g, c(.28), 1.4, .12, 6.4, -5.6, 1.3, 0); for (const z of [-2, 0, 2]) { box(g, c(.22), .08, 1.2, 1.7, -5.6, 1.42, z); screen(g, c, -6, 1.42, z + .1, PI / 2); }
    for (const [x, z] of [[-.8, .9], [1.4, .9], [3.6, .9]]) { cyl(g, c(-.3), .07, .07, 1.1, x, 0, z); cyl(g, c(-.3), .24, .24, .06, x, 0, z); } for (const x of [.3, 2.5]) box(g, c(-.18), 2.2, .1, .05, x, .92, .9);
    for (let i = 0; i < 7; i++) cyl(g, c(.24), .26, .26, .09, 6.3 + (i % 2) * .05, i * .09, .5); box(g, c(.16), 1.4, .8, 1.2, 6.2, 0, 2.4);
  },
  (g, c) => { // real estate
    const house = (x, z, s, k) => { box(g, c(k), 1 * s, .8 * s, .9 * s, x, 1.02, z, 0, .02); const f = new T.Mesh(geo('roof', () => new T.CylinderGeometry(0, .82, .6, 4)), mat(c(-.22))); put(g, f, x, 1.02 + .8 * s + .3 * s, z, PI / 4); f.scale.setScalar(s); box(g, c(-.3), .18 * s, .4 * s, .03, x, 1.02, z + .45 * s, 0, .01); };
    box(g, c(.2), 4.6, .14, 3.3, -.6, .88, -2.7); for (const x of [-2.6, 1.4]) for (const z of [-4, -1.4]) box(g, c(-.15), .14, .88, .14, x, 0, z, 0, .02); house(-1.9, -3.3, 1, .28); house(-.5, -2.2, .8, .12); house(.8, -3.4, 1.15, .22); for (const [x, z] of [[-1.2, -1.7], [.4, -1.8], [1.4, -2.2], [-2.4, -2]]) { cyl(g, c(-.25), .03, .03, .2, x, 1.02, z); ball(g, c(-.08), .19, x, 1.35, z); }
    for (const [x, w] of [[-5.6, 1.8], [-3.3, 1.5], [3.4, 1.7]]) { box(g, c(.26), w, 1.35, .1, x, 2.1, -5.4); box(g, c(-.22), w * .7, .05, .04, x, 2.75, -5.33, 0, .01); box(g, c(-.22), .05, .85, .04, x - w * .1, 2.35, -5.33, 0, .01); box(g, c(-.22), w * .3, .05, .04, x + w * .12, 2.45, -5.33, 0, .01); }
    box(g, c(-.14), 1.9, 3.5, .3, 5.9, 0, -5.2); box(g, c(.18), 1.5, 3.2, .16, 5.9, 0, -5); ball(g, c(-.35), .1, 5.35, 1.6, -4.85);
    box(g, c(.08), 1.5, .5, 3.4, -5.9, .15, .3, 0, .16); box(g, c(.02), .45, 1.35, 3.4, -6.55, .15, .3, 0, .18); for (const z of [-1.3, 1.9]) box(g, c(.02), 1.5, .85, .4, -5.9, .15, z, 0, .15); 
    box(g, c(.18), 2, 1.05, 1, 5.7, 0, -.7); screen(g, c, 5.7, 1.05, -.8); for (let i = 0; i < 3; i++) box(g, c(.3), .6, .05, .8, 5 + i * .03, 1.05 + i * .05, -.6, .1 * i, .01);
  },
  (g, c) => { // online store
    for (const x of [-5.6, -2.4, .8]) { for (let y = 0; y < 4; y++) { box(g, c(.2), 2.7, .1, 1.2, x, .2 + y * 1.05, -4.8, 0, .02); if (y < 4) for (let i = 0; i < 3; i++) { const h = .4 + ((x * 3 + y * 5 + i * 7) % 4 + 4) % 4 * .12; box(g, c([.08, .28, -.06][abs((x | 0) + y + i) % 3]), .68, h, .8, x - .85 + i * .85, .3 + y * 1.05, -4.8, 0, .03); } } for (const d of [-1.35, 1.35]) box(g, c(-.18), .1, 4.1, 1.2, x + d, 0, -4.8, 0, .02); }
    box(g, c(-.1), 1.5, .8, 6.8, 5.6, 0, -1.8, 0, .1); box(g, c(-.3), 1.2, .06, 6.8, 5.6, .8, -1.8, 0, .02); g.userData.belt = [-4.4, -2.3, -.2].map((z, i) => box(g, c([.3, .12, .24][i]), .85, .5 + i * .12, .85, 5.6, .86, z, .1 * i, .03));
    box(g, c(.16), 3, .12, 1.4, -5, 1, 1.2); for (const d of [-1.35, 1.35]) box(g, c(-.15), .12, 1, 1.2, -5 + d, 0, 1.2, 0, .02); box(g, c(.3), .9, .6, .8, -5.6, 1.12, 1.2, .2, .03); screen(g, c, -4.4, 1.12, 1.1, .3);
    for (const [x, y, z, s] of [[1.7, 0, 2.6, 1], [2.7, 0, 2.9, .75], [1.8, 1, 2.6, .7]]) box(g, c(s > .9 ? .1 : .24), s, s, s, x, y, z, s * .4, .03);
  },
  (g, c) => { // software team
    g.userData.leds = []; for (let i = 0; i < 6; i++) { const x = -5.9 + i * 1.65; box(g, c(-.3), 1.4, 3.7, 1.2, x, 0, -4.8, 0, .06); for (let y = 0; y < 8; y++) { box(g, c(-.2), 1.2, .32, .06, x, .3 + y * .41, -4.2, 0, .02); for (let k = 0; k < 3; k++) { const l = new T.Mesh(geo('led', () => new T.CircleGeometry(.045, 12)), new T.MeshBasicMaterial({ color: '#fff' })); l.position.set(x + .28 + k * .13, .47 + y * .41, -4.16); g.add(l); g.userData.leds.push(l); } } }
    const d = cyl(g, c(.24), 1.05, 1.05, .62, 5.7, 0, -4.2, 48); for (let i = 0; i < 3; i++) { cyl(g, c(i % 2 ? .12 : .26), 1.05, 1.05, .74, 5.7, i * .84, -4.2, 48); cyl(g, c(-.25), .98, .98, .1, 5.7, .74 + i * .84, -4.2, 48); } d.visible = false;
    for (const z of [-.9, 1.9]) { box(g, c(.22), 1.5, .12, 2.3, -5.7, 1, z); box(g, c(-.12), .12, 1, 2.1, -6.2, 0, z, 0, .02); box(g, c(-.12), .12, 1, 2.1, -5.2, 0, z, 0, .02); screen(g, c, -6, 1.12, z - .5, PI / 2); screen(g, c, -6, 1.12, z + .55, PI / 2); box(g, c(-.05), .7, .5, .7, -4.2, .3, z, 0, .12); box(g, c(-.05), .15, .9, .7, -3.85, .6, z, 0, .07); }
    box(g, c(.16), 1.6, 1.1, 1.6, 5.9, 0, 1.2); box(g, c(-.25), 1, .5, .8, 5.9, 1.1, 1.2);
  },
  (g, c) => { // factory
    box(g, c(-.12), 9, .9, 1.4, -2, 0, -4.2, 0, .1); box(g, c(-.34), 9, .06, 1.1, -2, .9, -4.2, 0, .02); g.userData.beltx = [-5.5, -3.2, -.9, 1.4].map((x, i) => { const p = cyl(g, c(i % 2 ? .3 : .14), .36, .36, .42, x, .96, -4.2, 6); return p; });
    cyl(g, c(-.28), .8, .95, .6, 4.4, 0, -3.9); const arm = new T.Group(); arm.position.set(4.4, .6, -3.9); g.add(arm); cyl(arm, c(.18), .55, .62, .7, 0, 0, 0); const up = box(arm, c(.24), .5, 2.5, .5, -.35, .5, 0, 0, .2); up.rotation.z = .28; const fore = new T.Group(); fore.position.set(-.75, 2.9, 0); arm.add(fore); const kn = cyl(fore, c(-.28), .36, .36, .7, 0, 0, 0); kn.rotation.x = PI / 2; kn.position.set(0, 0, 0); const f = box(fore, c(.24), 2.1, .38, .38, -1, -.2, 0, 0, .15); f.rotation.z = .25; box(fore, c(-.3), .14, .6, .5, -2.05, -.95, 0, 0, .04); g.userData.arm = arm;
    for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) { box(g, c(.14), 1.3, .9, 1.1, -5.9, y * 1, -.9 + x * 1.4, 0, .06); box(g, c(-.18), .05, .34, .7, -5.23, .25 + y, -.9 + x * 1.4, 0, .02); }
    for (let k = 0; k < 2; k++) { box(g, c(-.22), 2, .16, 1.6, 5.6, k * 1.15, -1.3, 0, .02); for (const x of [-.5, .5]) for (const z of [-.4, .4]) box(g, c(.2), .9, .9, .74, 5.6 + x, .18 + k * 1.15, -1.3 + z, 0, .04); }
    const gear = new T.Group(); gear.position.set(-5.2, 3.3, -5.3); g.add(gear); const gc = cyl(gear, c(.2), .8, .8, .2, 0, 0, 0); gc.rotation.x = PI / 2; gc.position.y = 0; for (let i = 0; i < 10; i++) { const t = box(gear, c(.2), .28, .3, .2, 0, 0, 0, 0, .03); t.position.set(cos(i * PI / 5) * .9, sin(i * PI / 5) * .9, 0); t.rotation.z = i * PI / 5; } g.userData.gear = gear;
  },
];
function screen(g, c, x, y, z, ry = 0) { const s = new T.Group(); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); box(s, c(-.3), .5, .06, .3, 0, 0, 0, 0, .02); box(s, c(-.3), .08, .3, .08, 0, .05, 0, 0, .02); box(s, c(-.34), 1.05, .7, .08, 0, .28, 0, 0, .04); box(s, c(.32), .92, .56, .03, 0, .35, .04, 0, .01); }
const STOPS = [[-1.5, 1.6], [-1.9, -1.6], [2.9, -1.9], [3.6, 2.3]], START = [.2, 5.2], GAP = 46;

function sign() {
  const mk = f => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); f(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const disc = (bg, fg, d) => mk(x => { x.fillStyle = bg; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = fg; x.lineWidth = 30; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.beginPath(); d(x); x.stroke(); });
  const t = { ok: disc('#fff', '#0b0b0b', x => { x.moveTo(74, 132); x.lineTo(112, 170); x.lineTo(184, 88); }), wait: disc('#fff', '#0b0b0b', x => { x.moveTo(100, 78); x.lineTo(100, 178); x.moveTo(156, 78); x.lineTo(156, 178); }), no: disc('#0b0b0b', '#fff', x => { x.moveTo(82, 82); x.lineTo(174, 174); x.moveTo(174, 82); x.lineTo(82, 174); }) };
  const s = new T.Sprite(new T.SpriteMaterial({ map: t.ok, depthTest: false, transparent: true })); s.renderOrder = 5; s.userData = t; return s;
}

export function rooms(canvas, plan) {
  const { r, size } = stage(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 160); scene.add(new T.HemisphereLight('#fff', '#d8d8d8', 1.75)); const s = sun(scene, 0, 0, 0, 13);
  const sets = R.map((f, i) => {
    const g = new T.Group(), H = HUES[i], c = l => tone(H, l > 0 ? l * .62 : l * .95); g.position.x = i * GAP;
    box(g, c(.05), 16, .5, 13, 0, -.5, 0, 0, .08); box(g, c(.09), 16, 4.9, .35, 0, 0, -6, 0, .05); box(g, c(-.03), .35, 4.9, 13, -7.85, 0, 0, 0, .05); f(g, c);
    const eye = cctv('#fbfbf8', '#0b0b0b'); eye.scale.setScalar(.36); eye.position.set(-6.9, 4.75, -5.1); g.add(eye); const rod = cyl(g, '#0b0b0b', .06, .06, .7, -7.25, 4.75, -5.45); rod.rotation.set(-.9, 0, .9);
    scene.add(g); return { g, eye };
  });
  const a = figure('#fdfdfb', true), boss = figure('#0b0b0b'); scene.add(a, boss); a.scale.setScalar(1.12); boss.scale.setScalar(1.28);
  const sg = sign(); sg.scale.setScalar(1.05); scene.add(sg);
  const gate = new T.Group(); cyl(gate, '#0b0b0b', .1, .12, 1.15, 0, 0, 0); const bar = new T.Group(); bar.position.y = 1; gate.add(bar); for (let i = 0; i < 6; i++) box(bar, i % 2 ? '#fdfdfb' : '#0b0b0b', .42, .2, .12, .3 + i * .42, -.1, 0, 0, .01); scene.add(gate);
  const coneM = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }); const cone = new T.Mesh(new T.ConeGeometry(1, 1, 40, 1, true).translate(0, -.5, 0), coneM); scene.add(cone);
  const spot = new T.Mesh(new T.CircleGeometry(1.15, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .3, depthWrite: false })); spot.rotation.x = -PI / 2; scene.add(spot);
  let cx = 0, small = false, w = 1, h = 1; const bg = new T.Color(HUES[0]), tmp = new T.Color(), eyeP = new T.Vector3(), aP = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  function layout(W, H) { w = W; h = H; small = W < 900; cam.aspect = W / H; cam.fov = small ? max(22, 25 / min(1, W / H * 1.35)) : 23; if (small) cam.setViewOffset(W, H, 0, H * .15, W, H); else cam.setViewOffset(W, H, W * .135, -H * .1, W, H); cam.updateProjectionMatrix(); }
  const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
  return {
    /** room: which workplace, t: seconds since the agent walked in, still: draw a settled frame */
    draw(room, t, time, dt, stopped) {
      size(layout); cx += (room * GAP - cx) * (1 - Math.exp(-dt * 5)); if (abs(cx - room * GAP) < .01) cx = room * GAP;
      sets.forEach((q, i) => q.g.visible = abs(i * GAP - cx) < GAP * .8);
      cam.position.set(cx + 21, 23, 33); cam.lookAt(cx - .1, .9, -.4); s.position.set(cx + 9, 17, 9); s.target.position.set(cx, 0, 0);
      const k = max(0, min(5, cx / GAP)), i0 = k | 0; tmp.set(HUES[i0]).lerp(new T.Color(HUES[min(5, i0 + 1)]), k - i0); bg.copy(tmp); r.setClearColor(bg, 1);
      const { step, walk, show } = plan(t), st = STOPS[min(3, step)], from = step ? STOPS[step - 1] : START, e = ease(min(1, walk)), job = JOBS[room][min(3, step)];
      const x = from[0] + (st[0] - from[0]) * e, z = from[1] + (st[1] - from[1]) * e, going = walk < 1; a.visible = abs(cx - room * GAP) < 14;
      a.position.set(room * GAP + x, going && !stopped ? abs(sin(time * 9)) * .1 : 0, z); const face = going ? Math.atan2(st[0] - from[0], st[1] - from[1]) : job === 'wait' ? PI * .68 : [-.9, -PI * .8, PI * .8, .7][min(3, step)]; let d = face - a.rotation.y; d = Math.atan2(sin(d), cos(d)); a.rotation.y += d * min(1, dt * 8); a.rotation.z = going && !stopped ? sin(time * 9) * .06 : 0;
      const on = a.visible && show > 0; const pop = min(1, show * 5); sg.visible = on; sg.material.map = sg.userData[job]; sg.scale.setScalar(1.15 * (1.6 - .6 * pop)); sg.material.opacity = pop; sg.position.set(a.position.x, 2.85, z);
      gate.visible = a.visible && job === 'no' && walk > .55; const fx = sin(face), fz = cos(face); gate.position.set(a.position.x + fx * 1.1 - fz * 1.3, 0, z + fz * 1.1 + fx * 1.3); gate.rotation.y = face; bar.rotation.z = (1 - min(1, max(0, walk < 1 ? 0 : show * 6 + .15))) * 1.35;
      boss.visible = a.visible && job === 'wait' && walk >= .6; const bk = ease(min(1, max(0, (walk - .6) / .4))); boss.position.set(a.position.x + 1.6 + (1 - bk) * 3, 0, z - 1 - (1 - bk) * 1.5); boss.rotation.y = PI * 1.68;
      const q = sets[room]; aP.set(a.position.x, .9, z); if (!stopped) aim(q.eye, aP, min(1, dt * 7)); q.eye.getWorldPosition(eyeP); spot.visible = cone.visible = a.visible && !stopped; spot.position.set(a.position.x, .015, z);
      const dir = _v.set(a.position.x, .02, z).sub(eyeP), L = dir.length(); cone.position.copy(eyeP); cone.scale.set(1.15, L, 1.15); cone.quaternion.setFromUnitVectors(up, dir.normalize().negate());
      for (const { g } of sets) if (g.visible && !stopped) { const u = g.userData; u.leds?.forEach((l, i) => l.visible = sin(time * (2 + i % 5) + i * 1.7) > -.2); u.belt?.forEach((b, i) => b.position.z = -5 + ((time * .5 + i * 2.1) % 6.4)); u.beltx?.forEach((b, i) => b.position.x = -6.1 + ((time * .5 + i * 2.1) % 8.2)); if (u.arm) u.arm.rotation.y = sin(time * .8) * .55; if (u.gear) u.gear.rotation.z = time * .4; }
      r.render(scene, cam);
    },
  };
}
// What happens at each stop, matching the log in index.html.
export const JOBS = [['ok', 'ok', 'no', 'no'], ['ok', 'ok', 'wait', 'no'], ['ok', 'ok', 'no', 'wait'], ['ok', 'ok', 'no', 'no'], ['ok', 'ok', 'no', 'no'], ['ok', 'ok', 'no', 'wait']];
