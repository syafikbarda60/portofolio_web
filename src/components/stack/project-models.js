// One 3D object per project. Each stands on y, faces +z and fits in a box about 2.6 units wide.
import * as THREE from 'three';
import { makeMaterials, part, group, flat, slab, rounded, box, cyl, buildPhone, buildNode, buildLaptop } from './models.js';

const H = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, r > 0.5 ? 40 : 22, r > 0.5 ? 28 : 14).scale(sx, sy, sz);
const tube = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 10);
const pill = (w, h, d = 0.03) => slab(rounded(w, h, h * 0.48), d, 0.006);
const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const heart = () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.3);
  s.bezierCurveTo(-0.5, 0, -0.4, 0.38, -0.18, 0.36); s.bezierCurveTo(-0.06, 0.36, 0, 0.26, 0, 0.2);
  s.bezierCurveTo(0, 0.26, 0.06, 0.36, 0.18, 0.36); s.bezierCurveTo(0.4, 0.38, 0.5, 0, 0, -0.3); return s;
};
const panel = (M, w, d, x, y, z, tilt) => {   // solar panel
  const it = [[box(w, 0.06, d), M.metal], [box(w - 0.08, 0.02, d - 0.08), M.lens, 0, 0.035, 0]];
  for (let i = 1; i < 4; i++) it.push([box(0.012, 0.01, d - 0.08), M.metal, -w / 2 + (w * i) / 4, 0.047, 0]);
  it.push([box(w - 0.08, 0.01, 0.012), M.metal, 0, 0.047, 0]);
  const p = part('SolarPanel', it); p.position.set(x, y, z); p.rotation.x = tilt; return p;
};
const seeded = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// Rangkul means "embrace": a soft companion holding the week's planner.
function rangkul(M) {
  const plan = [[slab(rounded(1.7, 1.2, 0.12), 0.12, 0.03), M.shell, 0, -0.4, 0.78], [slab(rounded(1.7, 0.26, 0.1), 0.05, 0.01), M.red, 0, 0.07, 0.84]];
  [0.24, 0.42, 0.62, 0.5, 0.3, 0.2, 0.14].forEach((h, i) => plan.push([slab(rounded(0.14, h, 0.03), 0.06, 0.008), i === 2 ? M.red : M.pcb, -0.6 + i * 0.2, -0.88 + h / 2, 0.86]));
  for (const x of [-0.5, 0.5]) plan.push([new THREE.TorusGeometry(0.08, 0.022, 10, 24), M.metal, x, 0.22, 0.8, 0, H]);
  return group('Rangkul', {
    companion: part('Companion', [
      [ball(1, 1, 1.02, 0.78), M.soft, 0, 0.1, 0], [ball(0.075), M.black, -0.27, 0.52, 0.7], [ball(0.075), M.black, 0.27, 0.52, 0.7],
      [tube([[-0.13, 0.38, 0.755], [0, 0.32, 0.77], [0.13, 0.38, 0.755]], 0.022), M.black],
      [ball(0.09, 1.2, 0.7, 0.4), M.red, -0.46, 0.38, 0.65], [ball(0.09, 1.2, 0.7, 0.4), M.red, 0.46, 0.38, 0.65],
      [ball(0.24, 1.2, 0.6, 1.4), M.soft, -0.4, -1.0, 0.25], [ball(0.24, 1.2, 0.6, 1.4), M.soft, 0.4, -1.0, 0.25],
      ...[-1, 1].flatMap((s) => [[tube([[s * 0.85, 0.1, 0.1], [s * 1.12, -0.2, 0.5], [s * 0.98, -0.4, 0.92], [s * 0.66, -0.42, 0.98]], 0.15), M.soft], [ball(0.17), M.soft, s * 0.64, -0.42, 0.98]]),
    ]),
    planner: part('Planner', plan),
  });
}

// Sajiwa: a conversation that leaves the phone.
function sajiwa(M) {
  const phone = buildPhone(M).node; phone.position.x = -0.2;
  const tail = (s) => shape([[0, 0], [s * 0.3, 0], [s * -0.08, -0.26]]);
  const bubbles = part('Bubbles', [
    [slab(rounded(1.3, 0.62, 0.2), 0.16, 0.04), M.pcb, 0.55, 0.62, 0.42], [slab(tail(1), 0.12, 0.02), M.pcb, 0.08, 0.36, 0.42],
    [pill(0.8, 0.08), M.shell, 0.45, 0.71, 0.51], [pill(0.5, 0.08), M.shell, 0.3, 0.53, 0.51],
    [slab(rounded(1.2, 0.5, 0.18), 0.16, 0.04), M.shell, -0.55, -0.22, 0.46], [slab(tail(-1), 0.12, 0.02), M.shell, -0.12, -0.43, 0.46],
    ...[-0.2, 0, 0.2].map((x) => [ball(0.06), M.black, -0.55 + x, -0.22, 0.55]),
  ]);
  const love = part('Heart', [[slab(heart(), 0.2, 0.05), M.red]]); love.position.set(0.75, -0.55, 0.4); love.rotation.z = -0.15;
  return group('Sajiwa', { phone, bubbles, love });
}

// Drift: a motion canvas with its curve, keyframes and timeline.
function drift(M) {
  const stage = [[slab(rounded(2.5, 1.5, 0.12), 0.12, 0.03), M.black, 0, 0.35, 0], [slab(rounded(2.3, 1.3, 0.07), 0.03, 0.006), M.shell, 0, 0.35, 0.06]];
  const curve = [[-0.95, -0.05, 0.14], [-0.45, 0.02, 0.2], [0, 0.4, 0.3], [0.4, 0.78, 0.2], [0.95, 0.76, 0.14]];
  stage.push([tube(curve, 0.035, 70), M.pcb]);
  for (const p of [curve[0], curve[2], curve[4]]) stage.push([box(0.17, 0.17, 0.1), M.gold, p[0], p[1], p[2], 0, 0, Math.PI / 4]);
  const line = [[slab(rounded(2.5, 0.72, 0.1), 0.12, 0.03), M.shell, 0, -0.85, 0.15]];
  [[-0.35, 1.1, M.red], [0.2, 1.5, M.pcb], [-0.1, 0.9, M.gold]].forEach(([x, w, m], i) => line.push([pill(w, 0.13, 0.07), m, x + 0.12, -0.65 - i * 0.2, 0.23]));
  line.push([slab(shape([[-0.07, -0.09], [0.1, 0], [-0.07, 0.09]]), 0.05, 0.01), M.black, -1.08, -0.65, 0.23]);
  return group('Drift', { stage: part('Canvas', stage), line: part('Timeline', line), ball: part('Ball', [[ball(0.2), M.red]]), head: part('Playhead', [[box(0.03, 0.78, 0.05), M.black, 0, -0.83, 0.29]]) });
}

// CREATION Exam: a proctor wall under a webcam, with one participant flagged.
function exam(M) {
  const it = [[slab(rounded(2.6, 1.7, 0.12), 0.14, 0.03), M.black, 0, 0.2, 0], [box(0.24, 0.5, 0.1), M.metal, 0, -0.8, -0.06], [slab(rounded(1.1, 0.7, 0.12), 0.07, 0.02), M.metal, 0, -1.06, 0.05, -H]];
  const flag = [];
  for (let i = 0; i < 6; i++) {
    const x = -0.8 + (i % 3) * 0.8, y = i < 3 ? 0.58 : -0.18, bad = i === 4, to = bad ? flag : it;
    to.push([slab(rounded(0.72, 0.66, 0.07), 0.05, 0.01), bad ? M.red : M.shell, x, y, bad ? 0.2 : 0.09]);
    const z = bad ? 0.25 : 0.14, m = bad ? M.shell : M.pcb;
    to.push([ball(0.12, 1, 1, 0.5), m, x, y + 0.08, z], [new THREE.SphereGeometry(0.22, 28, 12, 0, Math.PI * 2, 0, H).scale(1, 0.8, 0.35), m, x, y - 0.29, z]);
  }
  const cam = part('Webcam', [[slab(rounded(0.74, 0.32, 0.15), 0.24, 0.05), M.shell], [cyl(0.115, 0.08, 36), M.black, 0, 0, 0.13, H], [ball(0.085, 1, 1, 0.5), M.lens, 0, 0, 0.17], [ball(0.03), M.led, 0.25, 0, 0.13], [box(0.2, 0.12, 0.16), M.black, 0, -0.2, 0]]);
  cam.position.set(0, 1.3, 0.05);
  return group('CreationExam', { monitor: part('ProctorWall', it), cam, flag: part('Flagged', flag) });
}

// Swadaya Panen: a cut-out rice paddy with its multi-sensor node.
function paddy(M) {
  const it = [[slab(rounded(2.5, 2, 0.14), 0.34, 0.04), M.black, 0, -0.95, 0, -H], [slab(rounded(2.36, 1.86, 0.1), 0.06, 0.01), M.lens, 0, -0.77, 0, -H]];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const x = -0.95 + c * 0.38, z = -0.72 + r * 0.36;
    if (Math.hypot(x - 0.2, z - 0.0) < 0.28) continue;
    for (let b = 0; b < 5; b++) {
      const a = b * 1.256 + r + c, h = 0.42 + seeded(r * 31 + c * 7 + b) * 0.26;
      it.push([new THREE.ConeGeometry(0.028, h, 5), M.leaf, x + Math.cos(a) * 0.06, -0.74 + h / 2, z + Math.sin(a) * 0.06, Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26]);
    }
  }
  const box1 = buildNode(M).node; box1.scale.setScalar(0.3); box1.position.set(0.19, 0.42, 0.12);
  const mast = part('Mast', [
    [cyl(0.045, 2, 14), M.metal, 0.19, 0.2, 0], [box(0.9, 0.045, 0.045), M.metal, 0.19, 1.05, 0],
    ...[0, 1, 2, 3].map((i) => [cyl(0.15, 0.035, 28, 0.12), M.shell, -0.22, 0.86 + i * 0.065, 0]), [cyl(0.03, 0.3, 10), M.metal, -0.22, 0.95, 0],
    [cyl(0.1, 0.08, 28), M.black, 0.6, 1.11, 0], [new THREE.SphereGeometry(0.09, 28, 12, 0, Math.PI * 2, 0, H), M.shell, 0.6, 1.15, 0],
  ]);
  return group('SwadayaPanen', { field: part('Paddy', it), mast, box1 });
}

// NPK Analyzer: probes in a soil section, three readings, solar power.
function npk(M) {
  const it = [[slab(rounded(2.4, 0.95, 0.08), 1.3, 0.03), M.soil, 0, -0.75, 0], [slab(rounded(2.4, 1.3, 0.08), 0.1, 0.03), M.leaf, 0, -0.26, 0, -H]];
  for (let i = 0; i < 16; i++) it.push([ball(0.03 + seeded(i) * 0.05), i % 3 ? M.black : M.gold, -1.05 + seeded(i + 9) * 2.1, -1.1 + seeded(i + 40) * 0.6, 0.64]);
  // Probe shown against the cut face of the soil.
  it.push([slab(rounded(0.62, 0.5, 0.08), 0.24, 0.04), M.black, -0.55, 0.05, 0.62], [pill(0.4, 0.09), M.red, -0.55, 0.12, 0.75]);
  for (const x of [-0.2, 0, 0.2]) it.push([cyl(0.032, 0.72, 14), M.metal, -0.55 + x, -0.52, 0.7], [new THREE.ConeGeometry(0.032, 0.1, 14), M.metal, -0.55 + x, -0.93, 0.7, Math.PI]);
  it.push([tube([[-0.55, 0.3, 0.6], [-0.5, 0.6, 0.5], [0.1, 0.55, 0.1], [0.6, 0.35, -0.2]], 0.032), M.red]);
  const bar = (h, m, i) => { const b = part(`Bar${'NPK'[i]}`, [[slab(rounded(0.22, h, 0.05), 0.2, 0.03), m, 0, h / 2, 0]]); b.position.set(0.25 + i * 0.32, -0.2, 0.4); return b; };
  it.push([cyl(0.045, 1.5, 14), M.metal, 0.6, 0.45, -0.3]);
  return group('NpkAnalyzer', { soil: part('SoilSection', it), n: bar(0.56, M.pcb, 0), p: bar(0.85, M.gold, 1), k: bar(0.42, M.red, 2), panel: panel(M, 1.6, 0.95, 0.5, 1.2, -0.25, 0.6) });
}

// Rat detection: the node, its ultrasonic horn, and what the thermal camera sees.
function rat(M) {
  const art = ['............', '.....##.....', '..#######...', '.#########..', '###########.', '.########.#.', '..##..##..#.', '.........#..'];
  const it = [[slab(rounded(2.3, 1.6, 0.1), 0.1, 0.03), M.black, 0.35, 0.5, -0.35]];
  art.forEach((row, r) => [...row].forEach((ch, c) => {
    const core = ch === '#' && r > 1 && r < 6 && c > 1 && c < 8, d = core ? 0.24 : ch === '#' ? 0.15 : 0.05;
    it.push([box(0.155, 0.155, d), core ? M.gold : ch === '#' ? M.red : M.pcb, -0.6 + c * 0.172, 1.1 - r * 0.172, -0.3 + d / 2]);
  }));
  const eye = buildNode(M).node; eye.scale.setScalar(0.42); eye.position.set(-0.85, -0.78, 0.55); eye.rotation.y = 0.3;
  const horn = part('Repeller', [[cyl(0.34, 0.3, 40, 0.12), M.shell, 0, 0, 0.1, -H], [cyl(0.29, 0.02, 40), M.black, 0, 0, 0.25, H], [box(0.3, 0.3, 0.24), M.black, 0, 0, -0.12]]);
  const wave = (r) => { const w = part('Wave', [[new THREE.TorusGeometry(r, 0.024, 8, 40, 1.3), M.red, 0, 0, 0, 0, 0, -0.65]]); w.position.set(0.3, -0.86, 0.62); return w; };
  horn.position.set(0.3, -0.86, 0.4);
  return group('RatDetection', { thermal: part('ThermalImage', it), eye, horn, w1: wave(0.5), w2: wave(0.72), w3: wave(0.94) });
}

// ExpenseTracker: a category donut and the money behind it.
function expense(M) {
  const phone = buildPhone(M).node; phone.position.x = -0.35; phone.rotation.y = 0.12;
  const arc = (from, len, m) => [new THREE.TorusGeometry(0.4, 0.13, 18, 60, len), m, 0, 0, 0, 0, 0, from];
  const donut = part('Donut', [arc(0.08, 2.5, M.red), arc(2.7, 1.7, M.pcb), arc(4.52, 1.68, M.gold)]); donut.position.set(-0.3, 0.35, 0.42);
  const coins = [];
  [[0.55, 0.3, 7], [1.05, 0.05, 4], [0.7, 0.72, 2]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) coins.push([cyl(0.24, 0.085, 40), M.gold, x + seeded(i + n) * 0.04, -1.06 + i * 0.1, z], [cyl(0.17, 0.012, 32), M.shell, x + seeded(i + n) * 0.04, -1.012 + i * 0.1, z]); });
  return group('ExpenseTracker', { phone, donut, coins: part('Coins', coins) });
}

// SITIGA: a height and weight stand that reads a child's RFID card.
function sitiga(M) {
  const it = [
    [slab(rounded(1.5, 1.2, 0.16), 0.18, 0.04), M.shell, -0.2, -1.1, 0, -H], [slab(rounded(1.2, 0.8, 0.12), 0.03, 0.006), M.black, -0.2, -0.995, 0.12, -H],
    [slab(rounded(0.34, 2.35, 0.08), 0.14, 0.03), M.shell, -0.2, 0.12, -0.45],
    [slab(rounded(0.62, 0.4, 0.07), 0.16, 0.03), M.black, 0.45, 0.62, -0.4], [pill(0.4, 0.09), M.shell, 0.45, 0.68, -0.31], [pill(0.26, 0.07), M.red, 0.38, 0.54, -0.31],
    // A wooden-toy child, not a portrait of anyone.
    [ball(0.2), M.soft, -0.2, 0.36, -0.05], [cyl(0.2, 0.72, 32, 0.13), M.pcb, -0.2, -0.16, -0.05], [cyl(0.065, 0.44, 16), M.soft, -0.29, -0.74, -0.05], [cyl(0.065, 0.44, 16), M.soft, -0.11, -0.74, -0.05],
  ];
  for (let i = 0; i < 20; i++) it.push([box(i % 5 ? 0.09 : 0.17, 0.016, 0.01), M.black, -0.3 + (i % 5 ? 0 : 0.04), -0.8 + i * 0.1, -0.375]);
  const card = part('RfidCard', [[slab(rounded(0.95, 0.6, 0.07), 0.04, 0.012), M.red], [slab(rounded(0.17, 0.13, 0.03), 0.02, 0.004), M.gold, -0.28, 0.06, 0.025], [pill(0.5, 0.05), M.shell, -0.1, -0.17, 0.025],
    ...[0.09, 0.16, 0.23].map((r) => [new THREE.TorusGeometry(r, 0.014, 8, 24, 1.5), M.shell, 0.1, 0.08, 0.03, 0, 0, -0.75])]);
  card.position.set(0.82, -0.25, 0.42); card.rotation.set(-0.1, -0.25, 0.14);
  return group('Sitiga', { stand: part('MeasuringStand', it), card, slider: part('Slider', [[box(0.62, 0.09, 0.62), M.red, -0.2, 0.62, -0.12], [box(0.44, 0.2, 0.2), M.red, -0.2, 0.62, -0.42]]) });
}

// WHS Maritime: a cargo ship whose load is the content the team ships.
function ship(M) {
  const hull = (y0, y1, m, w) => {
    const g = new THREE.ExtrudeGeometry(shape([[-1.3, y1], [-1.2, y0], [0.6, y0], [1.12, y0], [1.42, y1], [0.6, y1]]), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.61) p.setZ(i, p.getZ(i) * Math.max(0.04, 1 - (p.getX(i) - 0.6) / 0.84));
    g.computeVertexNormals(); return [g, m];
  };
  const it = [hull(-0.62, -0.4, M.red, 0.78), hull(-0.4, 0.02, M.black, 0.84), [box(1.95, 0.03, 0.72), M.metal, -0.25, 0.03, 0]];
  const col = [M.red, M.shell, M.pcb, M.gold];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) for (let k = 0; k < [3, 4, 3, 2][c]; k++) it.push([slab(rounded(0.37, 0.19, 0.012), 0.215, 0.008), col[(c * 3 + r * 2 + k * 5) % 4], -0.45 + c * 0.4, 0.15 + k * 0.2, -0.23 + r * 0.23]);
  it.push([box(0.36, 0.95, 0.66), M.shell, -1.0, 0.5, 0], [box(0.44, 0.16, 0.86), M.shell, -0.98, 1.0, 0], [box(0.02, 0.1, 0.74), M.lens, -0.755, 1.0, 0], [cyl(0.1, 0.36, 24), M.red, -1.1, 1.22, 0], [cyl(0.102, 0.08, 24), M.black, -1.1, 1.36, 0], [cyl(0.014, 0.5, 8), M.metal, -0.88, 1.3, 0]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) it.push([box(0.2, 0.05, 0.01), M.lens, -1.0, 0.35 + i * 0.18, s * 0.335]);
  const sea = [[slab(rounded(3.1, 1.6, 0.2), 0.3, 0.05), M.pcb, 0, -0.68, 0, -H]];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) sea.push([tube([[-1.3 + i * 0.7, -0.52, s * 0.62], [-1.12 + i * 0.7, -0.5, s * 0.57], [-0.94 + i * 0.7, -0.52, s * 0.62]], 0.02, 14), M.shell]);
  return group('WhsMaritime', { ship: part('Ship', it), sea: part('Sea', sea) });
}

// HIMASKOM: the association's structure growing out of a processor.
function himaskom(M) {
  const it = [[slab(rounded(1.7, 1.7, 0.1), 0.2, 0.03), M.black, 0, -1, 0, -H], [slab(rounded(1.2, 1.2, 0.08), 0.04, 0.01), M.metal, 0, -0.88, 0, -H]];
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const o = -0.63 + i * 0.18; it.push([box(0.24, 0.05, 0.08), M.gold, s * 0.94, -1.03, o], [box(0.08, 0.05, 0.24), M.gold, o, -1.03, s * 0.94]); }
  const cube = (x, y, z, r, m) => [slab(rounded(r, r, r * 0.18), r, r * 0.08), m, x, y, z];
  const rod = (a, b) => [tube([a, a.map((v, i) => (v + b[i]) / 2), b], 0.028, 8), M.metal];
  const top = [0, 0.95, 0], mid = [0, 0.25, 0];
  const tree = [];
  tree.push(rod([0, -0.9, 0], mid), rod(mid, top), cube(...top, 0.46, M.red), cube(...mid, 0.32, M.gold));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, p = [Math.cos(a) * 1.02, i % 2 ? -0.12 : -0.38, Math.sin(a) * 1.02];
    tree.push(rod(mid, p), cube(...p, 0.32, [M.pcb, M.shell, M.pcb][i % 3]));
  }
  return group('Himaskom', { chip: part('Chip', it), tree: part('AssociationTree', tree) });
}

/* ---------- Every object has its own life. t is seconds. ---------- */
const wave = (t, a = 0, b = 1) => a + (b - a) * (0.5 - 0.5 * Math.cos(t));
const curveBall = new THREE.CatmullRomCurve3([V(-0.95, -0.05, 0.34), V(-0.45, 0.02, 0.4), V(0, 0.4, 0.5), V(0.4, 0.78, 0.4), V(0.95, 0.76, 0.34)]);
const animators = {
  rangkul: (p, t, n) => { const s = Math.sin(t * 3) * 0.045; n.scale.set(1 - s, 1 + s, 1 - s); n.rotation.z = Math.sin(t * 1.5) * 0.09; },
  sajiwa: (p, t) => { const b = (t * 1.3) % 1; p.love.scale.setScalar(1 + 0.28 * Math.exp(-b * 6) + 0.18 * Math.exp(-Math.max(0, b - 0.22) * 9) * (b > 0.22)); p.bubbles.position.set(0, Math.sin(t * 2) * 0.07, Math.sin(t * 1.4) * 0.09); p.phone.rotation.y = Math.sin(t) * 0.12; },
  drift: (p, t) => { const k = wave(t * 1.6); curveBall.getPoint(k, p.ball.position); p.ball.scale.set(1 + Math.sin(t * 3.2) * 0.12, 1 - Math.sin(t * 3.2) * 0.12, 1); p.head.position.x = -0.75 + k * 1.75; },
  'creation-exam': (p, t) => { p.cam.rotation.y = Math.sin(t * 1.4) * 0.6; p.flag.position.z = wave(t * 3, 0, 0.32); },
  'swadaya-panen': (p, t) => { const leaf = p.field.getObjectByName('Paddy_leaf'), k = Math.sin(t * 1.8) * 0.2 + Math.sin(t * 3.1) * 0.06; leaf.matrixAutoUpdate = false; leaf.matrix.set(1, k, 0, k * 0.74, 0, 1, 0, 0, 0, k * 0.4, 1, k * 0.3, 0, 0, 0, 1); leaf.matrixWorldNeedsUpdate = true; },
  'npk-monitoring': (p, t) => { p.n.scale.y = wave(t * 2, 0.4, 1.3); p.p.scale.y = wave(t * 2 + 2, 0.4, 1.15); p.k.scale.y = wave(t * 2 + 4, 0.5, 1.9); p.panel.rotation.x = 0.6 + Math.sin(t * 0.8) * 0.3; },
  'rat-pest-detection': (p, t) => { [p.w1, p.w2, p.w3].forEach((w, i) => w.scale.setScalar(wave(t * 6 - i * 1.1, 0.72, 1.15))); p.eye.rotation.y = 0.3 + Math.sin(t * 1.2) * 0.4; p.horn.scale.setScalar(1 + Math.sin(t * 12) * 0.03); },
  'expense-tracker': (p, t) => { p.donut.rotation.z = -t * 1.3; p.donut.position.z = 0.42 + Math.sin(t * 2) * 0.08; p.coins.position.y = Math.abs(Math.sin(t * 3)) * 0.16; },
  sitiga: (p, t) => { p.slider.position.y = wave(t * 1.8, 0, 0.36); p.card.position.z = 0.42 + wave(t * 1.8 + 2, 0, 0.35); p.card.rotation.y = -0.25 + Math.sin(t * 1.8) * 0.2; },
  'whs-portal': (p, t) => { p.ship.rotation.z = Math.sin(t * 1.5) * 0.09; p.ship.rotation.x = Math.sin(t * 1.1) * 0.06; p.ship.position.y = Math.sin(t * 1.5 + 1) * 0.06; },
  'himaskom-profile': (p, t) => { p.tree.rotation.y = t * 0.8; p.tree.position.y = Math.sin(t * 2) * 0.05; },
};

export const projectModels = {
  rangkul, sajiwa, drift, 'creation-exam': exam, 'swadaya-panen': paddy, 'npk-monitoring': npk,
  'rat-pest-detection': rat, 'expense-tracker': expense, sitiga, 'whs-portal': ship, 'himaskom-profile': himaskom,
};

/** Build one project's object by its /work/ slug. Call animate(seconds) each frame. Unknown slugs get a laptop. */
export function buildProject(slug, M = makeMaterials()) {
  const made = (projectModels[slug] || buildLaptop)(M), run = animators[slug];
  made.animate = (t) => run?.(made.parts, t, made.node);
  made.animate(0.6);
  return made;
}
