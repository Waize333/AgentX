// The six checks as a walk through six concrete gates, following one agent action (the amber line).
import * as T from '../vendor/three.module.min.js';
const GAP = 15, N = 6, gateZ = i => -i * GAP;

function concrete() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { // soft stains
    const v = Math.random() > .5 ? 255 : 0, r = 20 + Math.random() * 110, a = Math.random() * 512, b = Math.random() * 512, g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, `rgba(${v},${v},${v},.05)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
  }
  for (let i = 0; i < 14000; i++) { const v = 90 + Math.random() * 80 | 0; x.fillStyle = `rgba(${v},${v},${v},.25)`; x.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
  x.fillStyle = 'rgba(20,20,20,.7)'; x.fillRect(0, 0, 512, 2); x.fillRect(0, 256, 512, 2); // casting joints
  for (const a of [64, 448]) for (const b of [64, 192, 320, 448]) { x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}
function glow() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}

export function corridor(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const scene = new T.Scene(); scene.background = new T.Color(0x060607); scene.fog = new T.FogExp2(0x060607, .034);
  const cam = new T.PerspectiveCamera(48, 1, .1, 140);
  scene.add(new T.HemisphereLight(0xffffff, 0x222222, .28));

  const tex = concrete(), mat = new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .6, roughness: .85, color: 0xb9b9b9 });
  const world = new T.Group(), gates = [];
  const pillar = new T.BoxGeometry(1.7, 7.6, 1.5), lintel = new T.BoxGeometry(9.4, 5.6, 1.5), wall = new T.BoxGeometry(9, 13, .8);
  for (let i = 0; i < N; i++) {
    const g = new T.Group(); g.position.z = gateZ(i);
    for (const s of [-1, 1]) {
      const p = new T.Mesh(pillar, mat); p.position.set(s * 3.85, 3.8, 0); g.add(p);
      const w = new T.Mesh(wall, mat); w.position.set(s * 9.2, 6.5, .1); g.add(w);
    }
    const l = new T.Mesh(lintel, mat); l.position.set(0, 10.4, 0); g.add(l);
    const edge = new T.MeshBasicMaterial({ color: 0xffffff }), e1 = new T.BoxGeometry(.05, 7.55, .05), e2 = new T.BoxGeometry(6, .05, .05);
    for (const s of [-1, 1]) { const m = new T.Mesh(e1, edge); m.position.set(s * 2.98, 3.8, .74); g.add(m); }
    const m = new T.Mesh(e2, edge); m.position.set(0, 7.54, .74); g.add(m);
    const sheet = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const s = new T.Mesh(new T.PlaneGeometry(5.9, 7.5), sheet); s.position.set(0, 3.78, .4); g.add(s);
    world.add(g); gates.push({ edge, sheet, flash: 0 });
  }
  scene.add(world);
  // a wet floor: the same world upside down, under dark glass
  const mirror = world.clone(); mirror.scale.y = -1; scene.add(mirror);
  const floor = new T.Mesh(new T.PlaneGeometry(80, 200), new T.MeshBasicMaterial({ color: 0x050506, transparent: true, opacity: .66 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -50; scene.add(floor);

  const amber = new T.Color(0xff9d1e), grey = new T.Color(0x777777);
  const lineM = new T.MeshBasicMaterial({ color: amber.clone(), fog: false, toneMapped: false }), line = new T.Mesh(new T.CylinderGeometry(.022, .022, 1, 6), lineM); line.rotation.x = Math.PI / 2;
  const line2 = line.clone(); scene.add(line, line2);
  const headM = new T.SpriteMaterial({ map: glow(), color: amber.clone(), blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const head = new T.Sprite(headM), head2 = head.clone(); scene.add(head, head2);
  const lamp = new T.PointLight(0xff9d1e, 26, 13, 1.8), key = new T.PointLight(0xffffff, 170, 34, 1.7), back = new T.PointLight(0xffffff, 260, 40, 1.7); scene.add(lamp, key, back);

  const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 16; pos[i * 3 + 1] = Math.random() * 9; pos[i * 3 + 2] = 14 - Math.random() * 105; }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ color: 0xffffff, size: .07, map: glow(), blending: T.AdditiveBlending, transparent: true, opacity: .5, depthWrite: false })); scene.add(dust);

  let W = 0, H = 0, mx = 0, my = 0, cx = 0, cy = 0, z = GAP / 2, dim = 0, last = 0;
  function size() {
    const b = canvas.getBoundingClientRect(); if (!b.width || (b.width === W && b.height === H)) return; W = b.width; H = b.height;
    const small = W < 760; r.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); r.setSize(W, H, false);
    cam.aspect = W / H; cam.fov = small ? 62 : 48;
    if (small) cam.setViewOffset(W, H, 0, H * .17, W, H); else cam.setViewOffset(W, H, -W * .2, 0, W, H);
    cam.updateProjectionMatrix();
  }
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  return {
    /** p: 0..1 through the section. Returns the index of the last gate passed (-1 for none). */
    draw(p, time, stopped) {
      size(); const dt = Math.min(time - last, .1), ease = 1 - Math.exp(-dt * 8); last = time;
      let s = p * N; const i = Math.min(N - 1, s | 0), t = s - i;
      if (i === 4) s = 4 + (t < .62 ? Math.min(t / .3, 1) * .4 : .4 + (t - .62) / .38 * .6); // the action waits for a person
      const target = GAP / 2 - s * GAP; z += (target - z) * ease;
      cx += (mx * 1.1 - cx) * .04; cy += (my * .5 - cy) * .04;
      cam.position.set(-1.9 + cx, 2.6 - cy, z + 9.5); cam.lookAt(-.1, 3, z - 8);
      const from = z + 24, len = from - z, y = 1.75;
      for (const [l, h, k] of [[line, head, 1], [line2, head2, -1]]) { l.scale.y = len; l.position.set(0, y * k, z + len / 2); h.position.set(0, y * k, z); const q = (k > 0 ? 2.3 : 1.7) + Math.sin(time * 5) * (stopped ? 0 : .16); h.scale.set(q, q, 1); }
      dim += ((stopped ? 1 : 0) - dim) * ease; lineM.color.copy(amber).lerp(grey, dim); headM.color.copy(lineM.color); lamp.color.copy(lineM.color);
      lamp.position.set(0, y, z + .3); key.position.set(-1.5, 6.4, z + 5); back.position.set(1, 5, z - 12);
      let passed = -1;
      gates.forEach((g, k) => {
        const done = z < gateZ(k); if (done) passed = k;
        if (done && !g.done) g.flash = 1; g.done = done; g.flash *= Math.exp(-dt * 5);
        g.edge.color.setScalar(done ? .95 : .2 + g.flash); g.sheet.opacity = done ? g.flash * .2 : .045 + .02 * Math.sin(time * 2 + k);
      });
      dust.position.y = Math.sin(time * .2) * .3; dust.position.x = Math.sin(time * .13) * .4;
      r.render(scene, cam); return passed;
    },
  };
}
