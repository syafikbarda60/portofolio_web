// 3D elements for "Outside the job": the rescue robot and the three places it walks through.
import * as THREE from 'three';
import { part, group, slab, rounded, box, cyl } from './models.js';
import { C, jobMaterials } from './job-models.js';

const H = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const flat = (g) => g.rotateX(-H);
const UP = V(0, 1, 0), q1 = new THREE.Quaternion(), d1 = V(0, 0, 0);
/** Stretch a unit-high cylinder between two points. */
export function strut(m, a, b) { d1.subVectors(b, a); const l = d1.length() || 1e-4; m.position.copy(a); m.quaternion.copy(q1.setFromUnitVectors(UP, d1.divideScalar(l))); m.scale.set(1, l, 1); }
const bar = (r, mat, r2 = r) => new THREE.Mesh(cyl(r, 1, 18, r2).translate(0, 0.5, 0), mat);

/* Six-legged search and rescue robot. Walks towards +x. walk(distance) places every foot from the distance alone, so it also walks backwards. */
export function buildRobot(M = jobMaterials()) {
  const node = new THREE.Group(), legsG = new THREE.Group(); node.name = 'RescueRobot'; legsG.name = 'Legs';
  const body = part('Body', [
    [flat(slab(rounded(2.1, 1.2, 0.34), 0.4, 0.07)), M.shell, 0, 0, 0], [flat(slab(rounded(1.5, 0.86, 0.2), 0.1, 0.03)), M.black, -0.12, 0.22, 0], [box(1.7, 0.09, 1.23), M.red, 0, -0.03, 0],
    [flat(slab(rounded(1.7, 0.9, 0.24), 0.16, 0.04)), M.black, 0, -0.24, 0], ...[-0.7, 0, 0.7].flatMap((x) => [-1, 1].map((s) => [cyl(0.17, 0.16, 28), M.black, x, -0.05, s * 0.62, H])),
    [cyl(0.02, 0.95, 8), M.black, -0.92, 0.6, 0.34], [new THREE.SphereGeometry(0.055, 14, 10), M.led, -0.92, 1.09, 0.34],
  ]);
  const head = part('Head', [
    [slab(rounded(0.62, 0.52, 0.14), 0.7, 0.05), M.gold, 0.1, 0.12, 0], [slab(rounded(0.46, 0.3, 0.1), 0.05, 0.01), M.black, 0.42, 0.14, 0, 0, H],
    ...[-0.12, 0.12].map((z) => [cyl(0.095, 0.08, 28), M.metal, 0.46, 0.15, z, 0, 0, H]), ...[-0.12, 0.12].map((z) => [cyl(0.065, 0.1, 24), M.lens, 0.47, 0.15, z, 0, 0, H]),
  ]); head.position.set(1.12, 0.12, 0);
  const lidar = part('Lidar', [[cyl(0.2, 0.2, 32), M.black, 0, 0.1, 0], [cyl(0.21, 0.05, 32), M.red, 0, 0.1, 0], [box(0.05, 0.1, 0.02), M.led, 0, 0.12, 0.2]]); lidar.position.set(0.62, 0.26, 0);
  const frame = new THREE.Group(); frame.name = 'Chassis'; frame.add(body, head, lidar); node.add(frame, legsG);
  const L1 = 0.68, L2 = 1.12, STRIDE = 1.5, legs = [];
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, x = 0.7 - Math.floor(i / 2) * 0.7, up = bar(0.085, M.gold, 0.075), low = bar(0.05, M.black, 0.075), knee = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 12), M.red), foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12), M.black);
    legsG.add(up, low, knee, foot); legs.push({ hip: V(x, -0.05, s * 0.66), reach: V(x * 1.32, 0, s * 1.3), off: (Math.floor(i / 2) + (i % 2)) % 2 ? 0.5 : 0, up, low, knee, foot, lift: 0 });
  }
  const a = V(0, 0, 0), f = V(0, 0, 0), k = V(0, 0, 0), n = V(0, 0, 0);
  /** dist: distance walked. ground(x, z): height under a foot. at: [start x, z of the track]. bob: extra body height. */
  const walk = (dist, ground = () => 0, at = [0, 0], bob = 0) => {
    const x = at[0] + dist, h = (g) => (ground(x + g, at[1] - 0.8) + ground(x + g, at[1] + 0.8)) / 2, front = h(0.8), rear = h(-0.8), beat = (dist / STRIDE) * Math.PI * 4;
    frame.position.set(x, (front + rear + h(0)) / 3 + 1.02 + Math.sin(beat) * 0.035 + bob, at[1]); frame.rotation.set(Math.sin(beat * 0.5) * 0.035, 0, Math.atan2(front - rear, 1.6) * 0.75); frame.updateMatrix();
    for (const l of legs) {
      const u = dist / STRIDE + l.off, c = Math.floor(u), g = u - c, plant = (m) => at[0] + (m - l.off + 0.25) * STRIDE + l.reach.x, sw = g < 0.5 ? 0 : (g - 0.5) * 2, e = sw * sw * (3 - 2 * sw);
      l.lift = Math.sin(sw * Math.PI); f.x = plant(c) + e * STRIDE; f.z = at[1] + l.reach.z; f.y = ground(f.x, f.z) + 0.09 + l.lift * 0.46;
      a.copy(l.hip).applyMatrix4(frame.matrix); d1.subVectors(f, a); const d = Math.min(d1.length(), L1 + L2 - 0.01); d1.normalize(); f.copy(a).addScaledVector(d1, d);
      const m = (L1 * L1 - L2 * L2 + d * d) / (2 * d), t = Math.sqrt(Math.max(0, L1 * L1 - m * m)); n.copy(UP).addScaledVector(d1, -UP.dot(d1)).normalize(); k.copy(a).addScaledVector(d1, m).addScaledVector(n, t);
      l.knee.position.copy(k); l.foot.position.copy(f); const kk = l.knee.position.clone(), ff = l.foot.position.clone(); strut(l.up, a, kk); strut(l.low, ff, kk);
    }
  };
  walk(0); return { node, parts: { frame, legs: legsG }, frame, head, lidar, legs, walk };
}

/* A wooden toy person. */
export function buildFigure(M = jobMaterials(), color = M.pcb) {
  return group('Figure', { figure: part('FigureBody', [[cyl(0.24, 0.72, 32, 0.15), color, 0, 0.36, 0], [new THREE.SphereGeometry(0.2, 28, 20), M.soft, 0, 0.88, 0], [cyl(0.25, 0.05, 32), M.black, 0, 0.025, 0]]) });
}

/* The organisation: one lead block, five units. Units are separate so they can move. */
export function buildOrg(M = jobMaterials()) {
  const mats = [M.shell, M.pcb, M.shell, M.red, M.pcb], unit = (m) => new THREE.Mesh(slab(rounded(1.95, 1.15, 0.16), 1.1, 0.06), m);
  const lead = part('Lead', [[slab(rounded(2.6, 1.2, 0.18), 1.2, 0.07), M.black], [slab(rounded(1.0, 0.1, 0.05), 0.04, 0.01), M.gold, 0, 0.16, 0.61], [slab(rounded(1.5, 0.1, 0.05), 0.04, 0.01), M.shell, 0, -0.1, 0.61]]);
  const units = mats.map((m, i) => { const u = unit(m); u.name = `Unit${i + 1}`; u.position.set(-5 + i * 2.5, 3.2, 0); return u; }), rods = mats.map(() => bar(0.07, M.metal)), posts = mats.map(() => bar(0.42, M.gold)), caps = mats.map(() => new THREE.Mesh(cyl(0.62, 0.14, 40), M.black));
  lead.position.y = 6.2; units.forEach((u, i) => { strut(rods[i], V(0, 5.6, 0), V(u.position.x, 3.78, 0)); posts[i].position.set(u.position.x, 0, 0); posts[i].scale.y = 2.5; caps[i].position.set(u.position.x, 2.55, 0); });
  const node = new THREE.Group(); node.name = 'Organisation'; node.add(lead, ...units, ...rods, ...posts, ...caps); return { node, parts: { lead, units, rods, posts, caps } };
}

/* Flag on a pole. raise(0..1). */
export function buildFlag(M = jobMaterials()) {
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9, 16, 4).translate(0.75, 0, 0), std(C.red, { side: THREE.DoubleSide })), rest = cloth.geometry.attributes.position.clone(); cloth.name = 'Cloth';
  const made = group('Flag', { pole: part('Pole', [[cyl(0.045, 3, 14), M.metal, 0, 1.5, 0], [new THREE.SphereGeometry(0.1, 18, 12), M.gold, 0, 3.05, 0]]), cloth });
  const raise = (k, t = 0) => { cloth.position.y = 0.6 + k * 1.9; const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest.getX(i) * 3.4 - t * 5) * 0.13 * rest.getX(i)); p.needsUpdate = true; }; raise(1); return { ...made, raise };
}

/* A system as a cube of 27 blocks around a red core. explode(0..1). */
export function buildSystemCube(M = jobMaterials()) {
  const mats = [M.shell, M.pcb, M.black, M.gold], cubes = [], g = slab(rounded(0.96, 0.96, 0.14), 0.96, 0.07), node = new THREE.Group(); node.name = 'SystemCube';
  for (let i = 0; i < 27; i++) { const p = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map((q) => q - 1), core = p.every((q) => !q), m = new THREE.Mesh(core ? new THREE.IcosahedronGeometry(0.56, 1) : g, core ? M.led : mats[(p[1] + 1 + (Math.abs(p[0]) + Math.abs(p[2])) * 2 + i) % 4]); m.name = core ? 'Core' : `Block${i}`; m.userData.p = V(...p); node.add(m); cubes.push(m); }
  const explode = (k, t = 0) => cubes.forEach((m, i) => { const p = m.userData.p, w = 1.0 + k * (0.85 + 0.12 * Math.sin(t * 1.4 + i)); m.position.copy(p).multiplyScalar(w); m.rotation.set(k * p.y * 0.5, k * p.x * 0.6, k * p.z * 0.5); }); explode(0.6);
  return { node, parts: { cubes }, explode };
}

export function buildMagnifier(M = jobMaterials()) {
  const glass = new THREE.Mesh(new THREE.CircleGeometry(1.12, 56), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })); glass.name = 'Glass';
  return group('Magnifier', { frame: part('MagnifierFrame', [[new THREE.TorusGeometry(1.2, 0.13, 20, 72), M.black], [cyl(0.1, 0.5, 20), M.metal, 0, -1.55, 0], [cyl(0.18, 1.7, 28, 0.15), M.red, 0, -2.6, 0]]), glass });
}

/* Branches of a shared project: a main line, and two branches that leave and merge back. grow(0..1). */
export function buildBranches(M = jobMaterials()) {
  const mk = (pts, mat, r, a, b) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), geo = new THREE.TubeGeometry(c, 90, r, 12), m = new THREE.Mesh(geo, mat); return { c, m, a, b, dots: [] }; };
  const lines = [mk([[0, 1.4, 0], [4, 1.4, 0], [8, 1.4, 0], [13, 1.4, 0]], M.black, 0.13, 0, 1), mk([[1.6, 1.4, 0], [2.8, 2.5, 0.1], [4, 3.3, 0.2], [6.2, 3.3, 0.2], [7.6, 2.5, 0.1], [8.8, 1.4, 0]], M.red, 0.13, 0.12, 0.68), mk([[4.2, 1.4, 0], [5.2, 0.75, 0.5], [6.6, 0.55, 0.8], [8.6, 0.55, 0.8], [10, 0.8, 0.5], [11, 1.4, 0]], M.pcb, 0.13, 0.32, 0.85)];
  const node = new THREE.Group(); node.name = 'Branches'; lines.forEach((l, j) => { node.add(l.m); for (const s of [[0.02, 0.22, 0.52, 0.82, 0.99], [0.34, 0.5, 0.66], [0.35, 0.62]][j]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 18), j ? l.m.material : M.shell), ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.06, 12, 36), M.black); d.position.copy(l.c.getPointAt(s)); d.add(ring); node.add(d); l.dots.push({ d, s }); } });
  const grow = (k, t = 0) => lines.forEach((l) => { const q = Math.min(1, Math.max(0, (k - l.a) / (l.b - l.a))), n = l.m.geometry.index.count; l.m.visible = q > 0.004; l.m.geometry.setDrawRange(0, Math.floor((q * n) / 72) * 72); l.dots.forEach(({ d, s }, i) => { const w = Math.min(1, Math.max(0, (q - s) / 0.08 + (s < 0.05 && q > 0 ? 1 : 0))), e = 1 + 2.7 * (w - 1) ** 3 + 1.7 * (w - 1) ** 2; d.visible = w > 0; d.scale.setScalar(Math.max(0.001, e * (1 + Math.sin(t * 3 + i * 2) * 0.05))); }); }); grow(1);
  return { node, parts: { lines }, lines, grow };
}

/* Training rubble. height(x) is what the robot's feet stand on. The course is 12 long and starts at x = 0. */
export const BUMPS = [[1.6, 2.4, 0.42], [3.9, 1.9, 0.85], [6.2, 2.6, 1.25], [8.6, 1.9, 0.7], [10.4, 1.4, 0.3]];
export const rubbleHeight = (x) => { let h = 0; for (const [c, w, t] of BUMPS) { const d = Math.abs(x - c), k = Math.min(1, Math.max(0, (w / 2 + 0.22 - d) / 0.3)); h = Math.max(h, t * k * k * (3 - 2 * k)); } return h; };
export function buildRubble(M = jobMaterials()) {
  const stone = std('#b9b2a4', { roughness: 0.95 }), dark = std('#8d877b', { roughness: 0.95 }), it = [];
  BUMPS.forEach(([c, w, h], i) => { it.push([box(w, h, 3.6), i % 2 ? dark : stone, c, h / 2, 0]); it.push([box(w * 0.7, 0.22, 1.5), stone, c + 0.3, h * 0.55, 2.0, 0.5, 0.3, 0.1], [box(0.9, 0.7, 0.8), dark, c - w * 0.4, 0.3, -2.3, 0.3, 0.6, 0.2]); for (let j = 0; j < 3; j++) it.push([cyl(0.035, 1.1, 8), M.red, c - w / 2 - 0.1, h * 0.72, -1.2 + j * 1.1, 0, 0, H + 0.25 * (j - 1)]); });
  it.push([box(4.2, 0.24, 0.24), M.red, 5.2, 1.5, -2.5, 0, 0.12, 0.34], [box(3.4, 0.24, 0.24), M.black, 8.6, 1.1, -2.7, 0, -0.2, -0.28], [new THREE.TorusGeometry(0.5, 0.2, 18, 40), M.black, 2.7, 0.2, 2.5, H], [new THREE.TorusGeometry(0.5, 0.2, 18, 40), M.black, 9.7, 0.55, 2.3, 0.4, 0.5]);
  for (const x of [-0.6, 12]) it.push([new THREE.ConeGeometry(0.28, 0.8, 28), M.red, x, 0.45, 2.4], [cyl(0.2, 0.12, 28, 0.17), M.shell, x, 0.45, 2.4], [box(0.66, 0.07, 0.66), M.black, x, 0.035, 2.4]);
  return group('Rubble', { rubble: part('RubbleBlocks', it) });
}

/* Test screen. draw(rows, on): rows are arrays of values from 0 to 1. */
export function buildScope(M = jobMaterials()) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 432; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const g = c.getContext('2d');
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.98), new THREE.MeshBasicMaterial({ map, toneMapped: false })); screen.position.z = 0.17; screen.name = 'Screen';
  const draw = (rows = [], on = 1) => { g.fillStyle = C.ink; g.fillRect(0, 0, 768, 432); g.strokeStyle = '#2c2c31'; g.lineWidth = 2; for (let x = 0; x <= 768; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 432); g.stroke(); } for (let y = 0; y <= 432; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(768, y); g.stroke(); }
    g.lineWidth = 9; g.lineJoin = 'round'; rows.forEach((r, j) => { g.strokeStyle = [C.gold, '#ff6a48', C.cream][j % 3]; g.beginPath(); const y0 = 128 + j * 124, n = Math.max(2, Math.floor(r.length * on)); for (let i = 0; i < n; i++) { const x = (i / (r.length - 1)) * 768, y = y0 - r[i] * 92; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }); map.needsUpdate = true; };
  draw([0, 1, 2].map((j) => Array.from({ length: 80 }, (_, i) => Math.max(0, Math.sin(i * 0.32 + j * 2)))));
  return { ...group('TestScreen', { frame: part('ScreenFrame', [[slab(rounded(5.8, 3.5, 0.24), 0.3, 0.07), M.shell], [box(0.24, 1.7, 0.2), M.metal, -1.7, -2.4, -0.05], [box(0.24, 1.7, 0.2), M.metal, 1.7, -2.4, -0.05], [flat(slab(rounded(5, 1.4, 0.3), 0.14, 0.03)), M.black, 0, -3.2, 0], ...[M.red, M.gold, M.pcb].map((m, i) => [cyl(0.11, 0.1, 24), m, 1.7 + i * 0.36, -1.62, 0.16, H])]), screen }), draw, map };
}

/* The red door at the end. open is not needed: the camera goes straight into the red. */
export function buildDoor(M = jobMaterials()) {
  const red = new THREE.MeshBasicMaterial({ color: C.red, toneMapped: false }), panel = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.3), red); panel.name = 'Door'; panel.position.set(0, 2.35, 0.2);
  return group('RedDoor', { frame: part('DoorFrame', [[box(0.34, 4.8, 0.6), M.black, -1.42, 2.4, 0], [box(0.34, 4.8, 0.6), M.black, 1.42, 2.4, 0], [box(3.2, 0.36, 0.6), M.black, 0, 4.76, 0], [box(3.9, 0.18, 2.4), M.shell, 0, 0.09, 1.0], [new THREE.SphereGeometry(0.13, 22, 16), M.gold, 0.92, 2.2, 0.32], [box(1.9, 0.04, 0.9), M.pcb, 0, 0.2, 1.3]]), panel });
}

export const crewModels = { robot: buildRobot, figure: buildFigure, organisation: buildOrg, flag: buildFlag, 'system-cube': buildSystemCube, magnifier: buildMagnifier, branches: buildBranches, rubble: buildRubble, 'test-screen': buildScope, 'red-door': buildDoor };
