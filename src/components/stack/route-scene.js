// The trip through the system. The visitor's request goes from the button to every device, in one continuous shot.
//   0.0-0.2 interface   0.2-0.4 API   0.4-0.6 services   0.6-0.8 data   0.8-1.0 clients
// Each part starts in the plain colour that the camera dived into at the end of the part before it.
import * as THREE from 'three';
import { word } from './letters.js';
import { C, jobMaterials, sign, buildBadge } from './job-models.js';
import { buildApi, buildPhone, buildLaptop } from './models.js';
import { buildProject } from './project-models.js';
import { buildPage, buildCursor, buildCity, buildGate, buildSeat, buildWall, buildTable } from './route-models.js';
import { frameCamera } from './framing.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, pop = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };
const bump = (k, a, b, w = 0.05) => ease((k - a) / w) * (1 - ease((k - b) / w));
const COLORS = [C.gold, C.green, C.red, C.cream, C.ink, C.green];

export function createRoute({ env, label, words = ['Interface', 'API', 'Services', 'Data', 'Clients'], endpoint = 'POST /api/visitors' }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.03, 160), M = jobMaterials(), back = COLORS.map((c) => new THREE.Color(c));
  scene.environment = env; scene.environmentIntensity = 0.6; const key = new THREE.DirectionalLight('#fff4e4', 2.5); key.position.set(-5, 9, 8); scene.add(key);
  const acts = COLORS.slice(0, 5).map(() => { const g = new THREE.Group(); scene.add(g); return g; }), [A, B, S, D, E] = acts;
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }), ball = (r) => new THREE.SphereGeometry(r, 18, 12);
  const put = (parent, o, x, y, z, s = 1) => { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g; };
  const wordMat = [M.black, M.shell, M.shell, M.red, M.shell], titles = words.map((t, i) => { const w = word(t, wordMat[i], { depth: 0.24 }); acts[i].add(w.g); return w; });
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.33, 1, 0.42), [M.red, M.red, M.red, M.red, label, label]); scene.add(parcel);
  const signs = [], board = (lines, o, w, h) => { const s = sign(lines, o); signs.push(s); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: s.map, transparent: true, toneMapped: false })); };

  // Interface
  const page = buildPage(M), pageAt = put(A, page.node, 0, 3.3, 0), cursor = buildCursor(M), cursorAt = put(A, cursor.node, 0, 0, 1.2, 0.85), send = board(['Send'], { w: 512, h: 128, align: 'center', max: 0.8 }, 2.1, 0.52); send.position.z = 0.135; page.parts.button.add(send);
  const ripples = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), basic(C.green, { transparent: true })); page.node.add(m); return m; });
  const shadeA = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), basic('#dc9925')); shadeA.scale.set(5.4, 1, 1.7); shadeA.position.y = 0.01; A.add(shadeA);

  // API
  const city = buildCity(M), gate = buildGate(M), gateAt = put(B, gate.node, 0, 0, -1), badge = buildBadge(M), post = board([endpoint], { w: 1400, h: 260, align: 'center', max: 0.62, pad: 0.04 }, 4.7, 0.87); B.add(city.node); post.position.set(0, 4.1, 0.31); gate.node.add(post);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.05), basic('#ff6a48')); B.add(beam); B.add(badge.node);
  const exit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.6, 0.5), basic(C.red)); exit.position.set(0, 2.3, -15); B.add(exit);
  const lights = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(ball(0.09), M.led); B.add(m); return m; });

  // Services
  const seats = Array.from({ length: 8 }, (_, i) => { const s = buildSeat(M); s.at = put(S, s.node, -5.1 + (i % 4) * 3.4, 0, i < 4 ? 0.2 : 3.4); return s; }), wall = buildWall(M), wallAt = put(S, wall.node, 0, 3.95, -5.4), LEFT = 6;
  const other = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.92), basic(C.gold)); other.position.set(0, 1.4, 0.075); seats[LEFT].node.add(other);
  const wires = seats.map((s, i) => { const x = s.at.position.x, z = s.at.position.z, tx = -2.85 + (i % 4) * 1.9, c = new THREE.CatmullRomCurve3([V(x, 0.9, z - 0.2), V(x, 0.12, z - 0.9), V(mix(x, tx, 0.6), 0.08, -2.4), V(tx, 0.4, -4.6), V(tx, 2.2, -5.7), V(tx, i < 4 ? 4.8 : 3.0, -5.62)]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 60, i === LEFT ? 0.065 : 0.035, 8), i === LEFT ? M.gold : M.black); S.add(m); const dot = new THREE.Mesh(ball(0.1), M.shell); S.add(dot); return { c, dot }; });
  const alarm = new THREE.Mesh(ball(0.24), basic('#ffe6b0')); S.add(alarm); const tail = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(ball(0.2 - i * 0.022), basic(C.gold)); S.add(m); return m; });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 1.68), basic(C.cream)); flag.position.z = 0.3; wall.node.add(flag);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.22), basic(C.gold)); wall.node.add(halo);
  const floorS = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), basic('#bd2a0b')); floorS.scale.set(9.5, 1, 6.6); floorS.position.set(0, 0.005, 0.4); S.add(floorS);

  // Data
  const main = buildTable(M, { rows: 7, name: 'Visitors' }), mainAt = put(D, main.node, 0, 6.0, 0), sides = [-1, 1].map((s) => { const q = buildTable(M, { rows: 4, w: 3.6, cols: 2, name: s < 0 ? 'TableLeft' : 'TableRight' }); q.at = put(D, q.node, s * 6.0, 4.8, -1.8); return q; });
  const order = [3, 0, 5, 2, 6, 1, 4], SLOT = 3, linkMat = M.red, links = [-1, 1].map((s) => { const c = new THREE.CatmullRomCurve3([V(s * 3.7, 2.72, 0.1), V(s * 4.0, 2.9, 0.3), V(s * 4.0, 3.0, -0.6), V(s * 4.25, 3.0, -1.6)]), m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.07, 10), linkMat), a = new THREE.Mesh(ball(0.17), M.gold), b = a.clone(); D.add(m, a, b); return { c, m, a, b }; });
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 0.7), basic(C.ink, { transparent: true })); cap.position.z = 0.29; main.node.add(cap);
  const shadeD = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), basic('#e4dccb')); shadeD.scale.set(9.4, 1, 2.6); shadeD.position.set(0, -0.02, -0.6); D.add(shadeD);

  // Clients
  const hub = buildApi(M); hub.node.rotation.x = -Math.PI / 2; const hubAt = put(E, hub.node, 0, 1.5, 0, 1.5); const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.4, 1.4, 48), M.red); stand.position.y = 0.7; E.add(stand);
  const phone = buildPhone(M), patch = buildProject('swadaya-panen', M), rat = buildProject('rat-pest-detection', M), laptop = buildLaptop(M);
  const fit = (o, size) => { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), g = new THREE.Group(); o.position.sub(V(c.x, b.min.y, c.z)); g.add(o); g.userData.k = size / Math.max(z.x, z.y); return g; };
  const FIELD_AT = [4.1, 2.9], spots = [[laptop.node, 3.0, -5.6, 0.6, 0.5], [phone.node, 2.8, -2.7, 3.0, 0.3], [patch.node, 3.2, FIELD_AT[0], FIELD_AT[1], -0.35], [rat.node, 2.7, 6.4, -0.4, -0.55]].map(([o, size, x, z, ry]) => {
    const g = fit(o, size), at = put(E, g, x, 0, z), disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.18, 56), M.pcb); disc.position.y = 0.09; at.add(disc); g.position.y = 0.2; g.rotation.y = ry; g.scale.setScalar(g.userData.k);
    const c = new THREE.QuadraticBezierCurve3(V(0, 3.05, -0.2), V(x * 0.5, 5.6, z * 0.5), V(x, 3.2, z)), tube = new THREE.Mesh(new THREE.TubeGeometry(c, 48, 0.055, 8), M.red), copy = new THREE.Mesh(parcel.geometry, parcel.material); E.add(tube, copy); const dots = [0, 1].map(() => { const d = new THREE.Mesh(ball(0.12), M.led); E.add(d); return d; }); return { g, at, c, tube, copy, dots, n: tube.geometry.index.count };
  });
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(1.76, 56).rotateX(-Math.PI / 2), basic(C.green)); lawn.position.set(FIELD_AT[0], 0.19, FIELD_AT[1]); E.add(lawn);
  document.fonts?.load('800 100px Archivo').then(() => signs.forEach((s) => s.redraw()), () => {});

  const eye = V(0, 0, 0), aim = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
  const shot = (keys, k, far) => { let i = 0; while (i < keys.length - 2 && k > keys[i + 1][0]) i++; const e = ease((k - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); eye.fromArray(keys[i][1]).lerp(a.fromArray(keys[i + 1][1]), e); aim.fromArray(keys[i][2]).lerp(b.fromArray(keys[i + 1][2]), e); eye.sub(aim).multiplyScalar(far).add(aim); };
  const dive = (z, x, y, zz, near, dir = V(0, 0, 1), from = 9) => { if (z <= 0) return; a.set(x, y, zz); aim.lerp(a, ease(z * 2)); b.copy(a).addScaledVector(dir, from * (near / from) ** z); eye.lerp(b, ease(z * 1.8)); };
  const raise = (t, k, y, z, size, x = 0) => { t.g.position.set(x, y, z); t.g.scale.setScalar(size); t.list.forEach((l, i) => { const q = pop((k - i * 0.009) / 0.07); l.m.visible = k > i * 0.009; l.m.position.y = (q - 1) * 1.4; l.m.rotation.x = (1 - q) * -1.1; }); };
  const wide = (i, w) => w / titles[i].width;

  return {
    scene, camera,
    update({ p, t, w, h, inset, calm, lean }) {
      const n = Math.min(4, Math.floor(p * 5)), k = p >= 1 ? 1 : p * 5 - n, tall = w < h, T = calm ? 0.8 : t, z = calm ? 0 : clamp((k - 0.86) / 0.13); let shake = 0;
      acts.forEach((g, i) => { g.visible = i === n; }); scene.background = back[n]; parcel.visible = false;

      if (n === 0) {
        const zoom = clamp((k - 0.13) / 0.12); raise(titles[0], k - 0.01, tall ? 7.9 : 1.5, tall ? -4 : -6.4, wide(0, tall ? 5.9 : 19)); pageAt.scale.setScalar(tall ? 0.72 : 1); pageAt.position.set(tall ? 0 : 0.4, tall ? 4.5 : 3.3, 0); pageAt.rotation.y = mix(-0.5, tall ? -0.06 : -0.24, ease(k / 0.4)) + lean.x * 0.12; shadeA.position.x = 0.4; shadeA.visible = !tall;
        page.parts.frame.scale.setScalar(Math.max(0.001, pop(zoom)));
        page.parts.panels.forEach((o, i) => { const q = clamp((k - 0.18 - i * 0.022) / 0.14), e = ease(q), f = o.userData.still ? 0 : ease((k - 0.45 - i * 0.022) / 0.1), d = o.userData.home; o.visible = q > 0; o.position.set(d.x + (1 - e) * (rnd(i) - 0.5) * 16, d.y + (1 - e) * (rnd(i + 7) - 0.3) * 8, (1 - e) * (5 + rnd(i + 3) * 4) + Math.sin(f * Math.PI) * 1.3 + (calm ? 0 : Math.sin(t * 1.6 + i) * 0.04)); o.rotation.set((1 - e) * (rnd(i + 11) - 0.5) * 4, (1 - e) * 3 + f * Math.PI, (1 - e) * (rnd(i + 17) - 0.5) * 3); });
        const go = ease((k - 0.62) / 0.12), press = Math.sin(clamp((k - 0.755) / 0.06) * Math.PI), btn = page.parts.button, q = ease((k - 0.3) / 0.08); btn.scale.setScalar(Math.max(0.001, pop(q))); btn.position.z = 0.1 - press * 0.12; send.material.opacity = 1 - clamp(z * 4);
        const home = btn.userData.home; a.set(home.x + 0.5, home.y - 0.05, 0.4 - press * 0.1); page.node.localToWorld(a); cursorAt.visible = k > 0.55 && z < 0.5; cursorAt.position.set(9, -1.5, 5).lerp(a, go); cursorAt.position.z += z * 1.2; cursorAt.scale.setScalar((tall ? 0.62 : 0.85) * (1 - z)); cursorAt.rotation.y = pageAt.rotation.y;
        ripples.forEach((r, i) => { const s = clamp((k - 0.785 - i * 0.03) / 0.09); r.visible = s > 0 && s < 1; r.position.set(home.x, home.y, 0.3); r.scale.set(1.35 + s * 0.8, 0.36 + s * 0.8, 1); r.material.opacity = 1 - s; });
        a.set(2.35, -1.28, 0.2); page.node.localToWorld(a); const came = ease((k - 0.32) / 0.14), away = ease((k - 0.79) / 0.07); parcel.visible = k > 0.32; b.set(-9, 7, 5).lerp(a, came); page.node.localToWorld(a.set(home.x, home.y, 0.1)); b.lerp(a, away); parcel.position.copy(b); parcel.rotation.set((1 - came) * 5, pageAt.rotation.y + (1 - came) * 4, 0); parcel.scale.setScalar(mix(0.9, 0.5, came) * (tall ? 0.72 : 1) * (1 - away));
        shot([[0, [0, 3.0, 17], [0, 2.9, -2]], [0.13, [-1.6, 3.6, 18.5], [0, 3.0, -1]], [0.26, [-4.4, 4.4, 17], [0.2, 3.2, 0]], [0.42, [3.6, 3.2, 14.2], [0.3, 3.3, 0]], [0.6, [1.4, 3.1, 15], [0.4, 3.2, 0]], [0.74, [3.0, 2.0, 9.6], [1.6, 2.2, 0]], [1, [2.8, 1.8, 7.6], [2.0, 1.7, 0]]], k, tall ? (k > 0.6 ? 1.55 : 1.62) : 1); if (tall) { eye.y += 1.5; aim.y += 1.5; }
        page.node.localToWorld(a.set(home.x - 0.95, home.y, 0.24)); const c = a.clone(), dir = V(Math.sin(pageAt.rotation.y), 0, Math.cos(pageAt.rotation.y)); dive(z, c.x, c.y, c.z, 0.12, dir, 8);
      }
      if (n === 1) {
        raise(titles[1], k - 0.04, 0.3, -17.5, tall ? 6.6 : 8.2); if (tall) titles[1].g.scale.setScalar(wide(1, 9));
        const run = k < 0.5 ? mix(9, 1.5, ease((k - 0.08) / 0.3)) : mix(1.5, -14.6, ease((k - 0.475) / 0.31)), check = clamp((k - 0.36) / 0.09), ok = ease((k - 0.45) / 0.03), open = pop((k - 0.47) / 0.06); gate.open(clamp(open, 0, 1.2)); gate.lamp.color.set(ok > 0.5 ? '#7ddf8a' : C.red); gateAt.scale.setScalar(Math.max(0.001, pop((k - 0.1) / 0.12)));
        parcel.visible = k > 0.06; parcel.position.set(0, 0.95 + Math.abs(Math.sin(run * 1.6)) * 0.1, run); parcel.rotation.set(-0.12, Math.sin(run * 0.8) * 0.12, 0); parcel.scale.setScalar(1.0);
        beam.visible = check > 0 && check < 1; beam.position.set(0, 0.45 + Math.abs(Math.sin(check * 7)) * 1.2, run + 0.3); badge.node.visible = ok > 0; badge.node.scale.setScalar(Math.max(0.001, pop((k - 0.45) / 0.05)) * 1.5); badge.node.position.set(1.15, 1.6, run + 0.32); badge.node.rotation.y = (1 - ok) * 4;
        exit.scale.y = Math.max(0.001, pop((k - 0.5) / 0.1)); exit.position.y = 2.3 * exit.scale.y;
        lights.forEach((m, i) => { const lane = i % 2 ? 1 : -1, q = (T * 0.16 + i / 20) % 1; m.position.set(lane * 0.7, 0.12, mix(9, -14, q)); });
        shot([[0, [0, 14, 19], [0, 2, -6]], [0.13, [2.4, 4.6, 17.5], [0, 2.9, -3]], [0.34, [3.4, 1.7, 8.4], [0, 1.7, -0.6]], [0.5, [-3.0, 1.5, 8.2], [0.2, 2.0, -1.4]], [0.7, [1.6, 2.7, -0.4], [0, 1.6, -9]], [0.84, [0.4, 2.7, -5.4], [0, 2.1, -15]], [1, [0, 2.4, -8], [0, 2.3, -15]]], k, tall ? 1.6 : 1); if (tall) eye.x *= 0.45; dive(z, 0, 2.3, -14.7, 0.4, V(0, 0, 1), 8);
      }
      if (n === 2) {
        raise(titles[2], k - 0.01, tall ? 7.0 : 6.4, tall ? -5.6 : -6.4, wide(2, tall ? 6.8 : 12.6)); seats.forEach((s, i) => { const q = pop((k - 0.13 - i * 0.01) / 0.08); s.at.scale.setScalar(Math.max(0.001, q)); s.parts.page.rotation.z = calm ? 0 : Math.sin(t * 1.3 + i * 2) * 0.012; }); wallAt.scale.setScalar(Math.max(0.001, pop((k - 0.03) / 0.12)));
        const leave = ease((k - 0.33) / 0.07), fly = clamp((k - 0.4) / 0.17), hit = ease((k - 0.57) / 0.02); seats[LEFT].parts.page.position.set(leave * 1.9, 1.4 + Math.sin(leave * Math.PI) * 0.3, 0.09 + leave * 0.5); seats[LEFT].parts.page.rotation.z = -leave * 0.5; seats[LEFT].parts.page.scale.setScalar(Math.max(0.001, 1 - ease((k - 0.385) / 0.03))); other.visible = leave > 0.02;
        wires.forEach((q, i) => { q.dot.visible = k > 0.16 && (i !== LEFT || k < 0.33); q.c.getPointAt((T * 0.22 + i * 0.13) % 1, q.dot.position); }); const Q = wires[LEFT].c; alarm.visible = fly > 0 && hit < 1; Q.getPointAt(ease(fly), alarm.position); alarm.scale.setScalar(1 + Math.sin(t * 24) * 0.2); tail.forEach((m, i) => { const s = ease(fly) - (i + 1) * 0.022; m.visible = alarm.visible && s > 0; if (s > 0) Q.getPointAt(s, m.position); });
        wall.parts.tiles.forEach((m, i) => { const on = i === LEFT ? hit : 0; m.scale.setScalar(1 + on * 0.16 + (on && !calm ? Math.sin(t * 9) * 0.03 : 0)); m.position.z = 0.2 + on * 0.6; m.rotation.y = i === LEFT ? hit * Math.PI * 2 : 0; }); flag.position.set(wall.parts.tiles[LEFT].position.x, wall.parts.tiles[LEFT].position.y, 0.93); flag.visible = z > 0.02; halo.visible = hit > 0.01; halo.position.copy(flag.position).setZ(wall.parts.tiles[LEFT].position.z - 0.08); halo.scale.setScalar(Math.max(0.001, hit) * (calm ? 1 : 1 + Math.sin(t * 9) * 0.04)); flag.material.opacity = 1;
        const ring = wall.parts.beacon; ring.rotation.y = hit * T * 9; M.led.emissiveIntensity = 1.4 + hit * (calm ? 1 : 1.6 + Math.sin(t * 14)); shake = hit * (1 - ease((k - 0.59) / 0.08)) * 0.07;
        const f = Q.getPointAt(ease(fly)), sx = seats[LEFT].at.position.x;
        shot([[0, [0, 8, 22], [0, 5.4, -3]], [0.13, [-3.4, 6.6, 21], [0, 4.6, -3]], [0.21, [-6.4, 6.2, 16.5], [0, 3.6, -2]], [0.3, [sx - 2.2, 2.7, 9.0], [sx + 0.2, 1.4, 3.4]], [0.4, [sx - 1.4, 2.3, 8.6], [sx + 0.5, 1.4, 3.2]], [0.62, [2.6, 3.2, 3.6], [0.2, 4.0, -5.4]], [0.84, [-1.6, 4.4, 5.6], [0, 4.4, -5.4]], [1, [0.6, 3.4, 2], [0.95, 3.0, -5]]], k, tall ? 1.6 : 1);
        const chase = bump(k, 0.4, 0.49, 0.05); if (chase) { eye.lerp(a.set(f.x + 1.7, f.y + (tall ? 4.4 : 2.0), f.z + (tall ? 5.4 : 3.9)), chase); aim.lerp(b.copy(f), chase); }
        dive(z, wallAt.position.x + flag.position.x, wallAt.position.y + flag.position.y, wallAt.position.z + 0.93, 0.2, V(0, 0, 1), 7);
      }
      if (n === 3) {
        raise(titles[3], k - 0.01, tall ? 8.2 : 0.5, tall ? -4.5 : -7.6, tall ? wide(3, 5.4) : 6.4); mainAt.scale.setScalar(tall ? 0.68 : 1); mainAt.position.y = tall ? 6.4 : 6.0; cap.material.opacity = clamp(z * 3); cap.visible = z > 0; const headUp = pop((k - 0.12) / 0.07); main.parts.head.scale.setScalar(Math.max(0.001, headUp)); mainAt.rotation.y = lean.x * 0.12;
        const sort = ease((k - 0.24) / 0.14), room = ease((k - 0.42) / 0.07), drop = clamp((k - 0.42) / 0.12), land = Math.exp(-Math.max(0, k - 0.54) * 40) * (k > 0.54 ? 1 : 0);
        main.parts.rows.forEach((r, i) => { const q = ease((k - 0.14 - order[i] * 0.02) / 0.12), row = mix(order[i], i, sort), y = -0.86 - (row + (i >= SLOT ? room : 0)) * 0.7; r.visible = q > 0; r.position.set((1 - q) * (i % 2 ? 14 : -14), y - land * 0.08, Math.sin(sort * Math.PI) * ((i % 3) - 1) * 1.5 + (1 - q) * 2); r.rotation.y = (1 - q) * 2; });
        parcel.visible = k > 0.36; const e = ease(drop); const ms = mainAt.scale.x; a.set(0, mainAt.position.y - (0.86 + SLOT * 0.7) * ms, 0.05); b.set(-1, 10.5, 6).lerp(a, e); parcel.position.copy(b); parcel.rotation.set((1 - e) * 4.5, (1 - e) * 2.5, 0); const flat = ease((k - 0.5) / 0.05); parcel.scale.set(mix(1.0, 3.09, flat) * 1, mix(1.0, 0.64, flat), 1);
        parcel.scale.x = 1; parcel.scale.multiplyScalar(ms); main.parts.slot ??= (() => { const s = new THREE.Group(); s.add(...['l', 'r'].map((q) => new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.62, 0.36), M.red))); s.children[0].position.x = -2.4; s.children[1].position.x = 2.4; main.node.add(s); return s; })(); main.parts.slot.visible = flat > 0; main.parts.slot.position.y = -0.86 - SLOT * 0.7; main.parts.slot.children.forEach((m, i) => { m.scale.x = Math.max(0.001, flat); m.position.x = (i ? 1 : -1) * (1.2 + 1.2 * flat); });
        sides.forEach((s, i) => { const q = pop((k - 0.55 - i * 0.03) / 0.1); s.at.visible = k > 0.55 && !tall; s.at.scale.setScalar(Math.max(0.001, q)); s.parts.rows.forEach((r, j) => { r.position.y = -0.86 - j * 0.7; }); s.at.rotation.y = (i ? -1 : 1) * 0.3; });
        links.forEach((l, i) => { const g = ease((k - 0.64 - i * 0.02) / 0.09); l.m.visible = l.a.visible = g > 0.01 && !tall; l.m.geometry.setDrawRange(0, Math.floor(g * 40) * 60); l.a.position.copy(l.c.getPoint(0)); l.b.visible = g > 0.95 && !tall; l.c.getPoint((T * 0.7) % 1, l.b.position); });
        shot([[0, [0, 4.6, 17], [0, 3.3, -2]], [0.13, [-3, 5, 19], [0, 3.4, -1]], [0.24, [-8.2, 7.0, 15.5], [0, 3.9, 0]], [0.4, [7.0, 8.2, 14], [0, 3.9, 0]], [0.52, [3.2, 4.0, 10.4], [0.2, 3.6, 0]], [0.66, [-4.4, 5.2, 19], [0, 3.7, -0.6]], [0.84, [0, 5.0, 19.5], [0, 3.9, -0.4]], [1, [1.6, 5.2, 8], [1.8, 5.2, 0]]], k, tall ? 1.55 : 1); if (tall) { eye.y += 0.7; aim.y += 0.7; } dive(z, 2.95 * ms, mainAt.position.y - 0.05, 0.3, 0.05, V(0, 0, 1), 8);
      }
      if (n === 4) {
        raise(titles[4], k - 0.01, tall ? 7.4 : 0.9, tall ? -4 : -7.4, wide(4, tall ? 6.4 : 18)); hubAt.scale.setScalar(1.5 * Math.max(0.001, pop((k - 0.08) / 0.08))); parcel.visible = true; const inn = ease((k - 0.05) / 0.12); parcel.position.set(0, mix(11, 2.5 + Math.sin(T * 2) * 0.08, inn), 0); parcel.rotation.set(0, (1 - inn) * 6 + Math.sin(T * 0.9) * 0.3, 0); parcel.scale.setScalar(0.92);
        const all = ease((k - 0.7) / 0.05);
        spots.forEach((s, i) => { const from = 0.16 + i * 0.125, q = pop((k - 0.06 - i * 0.03) / 0.1), g = ease((k - from) / 0.05), f = ease((k - from - 0.02) / 0.07), got = f >= 1; s.at.visible = k > 0.06; s.at.scale.setScalar(Math.max(0.001, q) * (tall ? 0.8 : 1)); s.tube.visible = g > 0.01; s.tube.geometry.setDrawRange(0, Math.floor(g * 48) * 48); s.copy.visible = f > 0.01; s.c.getPointAt(f, s.copy.position); if (got) s.copy.position.y += 0.35 + (calm ? 0 : Math.abs(Math.sin(t * 3 + i)) * 0.22); s.copy.scale.setScalar(mix(0.3, 0.52, f)); s.copy.rotation.y = got ? Math.sin(T * 1.2 + i) * 0.4 : f * 6.28; const hop = clamp((k - from - 0.08) / 0.05); s.g.position.y = 0.2 + Math.sin(hop * Math.PI) * 0.8; s.g.scale.y = s.g.userData.k * (1 + Math.sin(hop * Math.PI * 2) * 0.1); s.dots.forEach((d, j) => { d.visible = all > 0.5; s.c.getPointAt((T * 0.6 + j / 2 + i * 0.1) % 1, d.position); }); });
        patch.animate(T); rat.animate(T); hub.parts.dots.position.z = Math.abs(Math.sin(T * 5)) * 0.15; const q = clamp((k - 0.16) / 0.5), ang = mix(-0.75, 0.7, ease(q)), near = bump(k, 0.14, 0.66, 0.06); lawn.visible = z > 0.001; if (z > 0) spots[2].g.scale.multiplyScalar(1 - ease(z * 1.6));
        shot([[0, [0, 4.4, 17], [0, 2.7, -2]], [0.12, [-2, 5.6, 19], [0, 2.7, 0]], [0.84, [0, 6.4, 19.4], [0, 2.7, 0]], [1, [2, 6, 13], [3, 1, 2]]], k, tall ? 2.0 : 1); a.set(Math.sin(ang) * 13.4, 4.4, Math.cos(ang) * 13.4).multiplyScalar(tall ? 1.75 : 1); eye.lerp(a, near); b.set(Math.sin(ang) * 2.4, 2.4, Math.cos(ang) * 1.0); aim.lerp(b, near);
        dive(z, FIELD_AT[0], 0.2, FIELD_AT[1], 0.3, V(0, 0.94, 0.34).normalize(), 9);
      }
      const free = 1 - ease((k - 0.86) / 0.04); camera.position.copy(eye); camera.position.x += lean.x * 1.1 * free; camera.position.y = Math.max(0.35, camera.position.y - lean.y * 0.6 * free + (calm ? 0 : Math.sin(p * 9000) * shake)); camera.lookAt(aim);
      frameCamera(camera, { w, h, inset, side: tall ? 0 : 0.085, lift: tall ? 0.09 : 0, amount: free * ease(k / 0.06) });
    },
    dispose() { signs.forEach((s) => s.map.dispose()); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m && m !== label) m.dispose(); }); }); },
  };
}
