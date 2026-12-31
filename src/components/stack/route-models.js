// 3D elements for the trip through the system: interface, API, services, data, clients.
import * as THREE from 'three';
import { part, group, slab, rounded, box, cyl } from './models.js';
import { C, jobMaterials, sign } from './job-models.js';

const H = Math.PI / 2;
const basic = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const line = (w, h = 0.09) => slab(rounded(w, h, h * 0.45), 0.04, 0.01);

/* Network plug. The tip is at the origin, the cable leaves at z = 0.95. */
export function buildPlug(M = jobMaterials()) {
  const it = [[box(0.26, 0.2, 0.5), M.shell, 0, 0, 0.2], [box(0.12, 0.05, 0.4), M.shell, 0, 0.13, 0.28, 0.12], [slab(rounded(0.36, 0.3, 0.07), 0.34, 0.04), M.red, 0, 0, 0.6], [cyl(0.12, 0.24, 20, 0.15), M.red, 0, 0, 0.86, -H]];
  for (let i = 0; i < 8; i++) it.push([box(0.016, 0.07, 0.2), M.gold, -0.098 + i * 0.028, -0.075, 0.06]);
  return group('NetworkPlug', { plug: part('Plug', it) });
}

/* A page in pieces. Every panel is light on the front and dark on the back, so a half turn changes the theme. */
export function buildPage(M = jobMaterials()) {
  const node = new THREE.Group(), panels = []; node.name = 'Page';
  const panel = (name, w, h, x, y, front, back) => {
    const it = [[slab(rounded(w, h, 0.13), 0.09, 0.02), M.shell, 0, 0, 0.045], [slab(rounded(w, h, 0.13), 0.09, 0.02), M.black, 0, 0, -0.045]];
    for (const [g, m, a, b] of front) it.push([g(), m, a, b, 0.11]); for (const [g, m, a, b] of back ?? front) it.push([g(), m === M.black ? M.shell : m, -a, b, -0.11, 0, Math.PI]);
    const p = part(name, it); p.position.set(x, y, 0); p.userData.home = p.position.clone(); node.add(p); panels.push(p); return p;
  };
  const frame = part('PageFrame', [[slab(rounded(7.9, 5.5, 0.34), 0.2, 0.05), M.black, 0, 0, -0.34], ...[M.red, M.soft, M.pcb].map((m, i) => [cyl(0.1, 0.1, 24), m, -3.55 + i * 0.3, 2.45, -0.2, H]), [slab(rounded(4.6, 0.26, 0.12), 0.05, 0.01), M.metal, 0.5, 2.45, -0.22]]); node.add(frame);
  panel('Menu', 7.3, 0.62, 0, 1.75, [[() => line(1.0, 0.16), M.red, -2.9, 0], [() => line(0.7), M.black, 0.9, 0], [() => line(0.7), M.black, 1.9, 0], [() => line(0.7), M.black, 2.9, 0]]);
  panel('Hero', 4.5, 2.1, -1.4, 0.24, [[() => line(3.2, 0.26), M.black, -0.35, 0.6], [() => line(2.4, 0.26), M.black, -0.75, 0.2], [() => line(2.9), M.pcb, -0.5, -0.22], [() => line(2.2), M.pcb, -0.85, -0.44], [() => slab(rounded(0.9, 0.9, 0.2), 0.12, 0.03), M.red, 1.5, -0.35]]);
  const ring = () => new THREE.TorusGeometry(0.42, 0.14, 16, 48); panel('Stat', 2.6, 2.1, 2.35, 0.24, [[ring, M.gold, 0, 0.22], [() => line(1.4), M.black, 0, -0.62], [() => line(0.9), M.black, 0, -0.82]]);
  const bars = (c) => [0.3, 0.55, 0.42, 0.74, 0.6].map((h, i) => [() => slab(rounded(0.16, h, 0.04), 0.07, 0.015), i === c ? M.red : M.pcb, -0.52 + i * 0.26, -0.42 + h / 2]);
  panel('CardA', 2.3, 1.2, -2.5, -1.62, bars(3)); panel('CardB', 2.05, 1.2, -0.17, -1.62, [[() => line(1.3, 0.16), M.black, -0.1, 0.3], [() => line(1.5), M.pcb, 0, 0], [() => line(1.1), M.pcb, -0.2, -0.24]]);
  const field = part('Field', [[slab(rounded(2.6, 0.56, 0.12), 0.1, 0.02), M.shell, 0, 0, 0.05], [slab(rounded(2.48, 0.44, 0.09), 0.03, 0.006), M.metal, 0, 0, 0.1]]); field.position.set(2.35, -1.28, 0); field.userData.home = field.position.clone(); node.add(field); panels.push(field); field.userData.still = true;
  const button = new THREE.Group(); button.name = 'Button'; const face = new THREE.Mesh(slab(rounded(2.6, 0.56, 0.24), 0.26, 0.05), basic(C.green)); button.add(face); button.position.set(2.35, -1.98, 0.1); button.userData.home = button.position.clone(); node.add(button);
  return { node, parts: { frame, panels, field, button } };
}

/* Mouse pointer. The tip is at the origin. */
export function buildCursor(M = jobMaterials()) {
  const draw = (s) => { const p = new THREE.Shape(); [[0, 0], [0, -1.5], [0.36, -1.16], [0.62, -1.74], [0.9, -1.62], [0.64, -1.05], [1.1, -1.02]].forEach(([x, y], i) => (i ? p.lineTo(x * s, y * s) : p.moveTo(0, 0))); return p; };
  return group('Cursor', { cursor: part('CursorArrow', [[slab(draw(1), 0.2, 0.05), M.black], [slab(draw(0.74), 0.24, 0.03), M.shell, 0.09, -0.2, 0]]) });
}

/* Circuit landscape with a road down the middle (towards -z). */
export function buildCity(M = jobMaterials()) {
  const it = [], board = new THREE.MeshStandardMaterial({ color: '#174c3f', roughness: 0.75, name: 'board' }), rnd = (i) => (Math.sin(i * 91.7) * 43758.5) % 1 * (Math.sin(i * 91.7) < 0 ? -1 : 1);
  it.push([box(70, 0.2, 60), board, 0, -0.1, -8]);
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1, z = 7 - Math.floor(i / 2) * 1.95, x = s * (3.6 + rnd(i) * 1.2 + (i % 4 > 1 ? 3.6 : 0)), w = 1.1 + rnd(i + 9) * 1.3, d = 1 + rnd(i + 5) * 0.7, h = 0.4 + rnd(i + 3) * 1.5;
    if (i % 5 === 3) { it.push([cyl(0.5, h * 1.2 + 0.5, 32), M.shell, x, h * 0.6 + 0.25, z], [cyl(0.51, 0.16, 32), M.red, x, h * 1.2 + 0.2, z]); continue; }
    it.push([slab(rounded(w, d, 0.1), h, 0.04), i % 7 === 2 ? M.shell : M.black, x, h / 2, z, -H]); for (let j = 0; j < 4; j++) for (const q of [-1, 1]) it.push([box(0.24, 0.06, 0.1), M.metal, x + q * (w / 2 + 0.1), 0.05, z - d / 2 + 0.2 + j * ((d - 0.4) / 3)]);
    it.push([box(Math.abs(x) - w / 2 - 0.9, 0.03, 0.07), M.gold, s * (0.9 + (Math.abs(x) - w / 2 - 0.9) / 2), 0.02, z + 0.2]);
  }
  it.push([box(1.7, 0.05, 34), M.gold, 0, 0.02, -5]); for (let z = 9; z > -20; z -= 1.3) it.push([box(0.1, 0.02, 0.6), M.black, 0, 0.055, z]);
  return group('CircuitCity', { city: part('City', it) });
}

/* The check at the API door. open(0..1) lifts the arms. The lamp has its own material. */
export function buildGate(M = jobMaterials()) {
  const lamp = basic(C.red); lamp.name = 'gateLamp';
  const arm = (s) => { const it = []; for (let i = 0; i < 5; i++) it.push([box(0.36, 0.2, 0.14), i % 2 ? M.shell : M.red, -s * (0.18 + i * 0.36), 0, 0]); const g = part(s < 0 ? 'ArmLeft' : 'ArmRight', it); g.position.set(s * 1.7, 0.85, 0); return g; };
  const left = arm(-1), right = arm(1), frame = part('GateFrame', [[box(0.42, 3.7, 0.5), M.shell, -1.95, 1.85, 0], [box(0.42, 3.7, 0.5), M.shell, 1.95, 1.85, 0], [box(5.0, 1.0, 0.6), M.black, 0, 4.1, 0], [cyl(0.24, 0.16, 32), M.black, -1.95, 2.5, 0.28, H], [cyl(0.24, 0.16, 32), M.black, 1.95, 2.5, 0.28, H], [cyl(0.17, 0.2, 32), lamp, -1.95, 2.5, 0.3, H], [cyl(0.17, 0.2, 32), lamp, 1.95, 2.5, 0.3, H]]);
  const open = (k) => { left.rotation.z = k * 1.35; right.rotation.z = -k * 1.35; }; open(0); return { ...group('Gate', { frame, left, right }), open, lamp };
}

/* One exam place. The page on the screen slides away when the student leaves the tab. */
export function buildSeat(M = jobMaterials()) {
  const head = (m) => [[cyl(0.17, 0.05, 28), m, 0, 0.12, 0.06, H], [slab(rounded(0.56, 0.26, 0.12), 0.05, 0.01), m, 0, -0.2, 0.06]];
  const page = part('ExamPage', [[slab(rounded(1.42, 0.92, 0.06), 0.03, 0.006), M.shell], ...head(M.pcb).map(([g, m, x, y, z, r]) => [g, m, x - 0.36, y, 0.04, r]), [line(0.5), M.black, 0.3, 0.18, 0.03], [line(0.5), M.black, 0.3, 0, 0.03], [line(0.36), M.red, 0.23, -0.18, 0.03]]); page.position.set(0, 1.4, 0.09);
  return group('ExamSeat', { desk: part('Desk', [[box(1.9, 0.09, 1.0), M.shell, 0, 0.6, 0.1], [box(0.08, 0.6, 0.8), M.black, -0.85, 0.3, 0.1], [box(0.08, 0.6, 0.8), M.black, 0.85, 0.3, 0.1], [slab(rounded(1.62, 1.12, 0.1), 0.12, 0.03), M.black, 0, 1.4, 0], [box(0.12, 0.3, 0.1), M.metal, 0, 0.78, -0.02], [slab(rounded(0.8, 0.3, 0.05), 0.04, 0.01), M.black, 0, 0.67, 0.36, -H]]), page });
}

/* The proctor's wall: eight tiles and a warning light. Tiles are separate. */
export function buildWall(M = jobMaterials()) {
  const node = new THREE.Group(), tiles = []; node.name = 'ProctorWall';
  node.add(part('WallFrame', [[slab(rounded(8.0, 4.0, 0.24), 0.3, 0.06), M.black], [box(0.3, 2.2, 0.3), M.metal, -2.6, -2.9, -0.05], [box(0.3, 2.2, 0.3), M.metal, 2.6, -2.9, -0.05], [box(6.6, 0.16, 1.4), M.black, 0, -3.9, 0]]));
  for (let i = 0; i < 8; i++) { const t = part(`Tile${i + 1}`, [[slab(rounded(1.76, 1.68, 0.12), 0.1, 0.02), M.shell], [cyl(0.3, 0.06, 32), M.pcb, 0, 0.26, 0.07, H], [slab(rounded(0.96, 0.44, 0.2), 0.06, 0.01), M.pcb, 0, -0.34, 0.07]]); t.position.set(-2.85 + (i % 4) * 1.9, i < 4 ? 0.93 : -0.93, 0.2); node.add(t); tiles.push(t); }
  const beacon = part('Beacon', [[cyl(0.34, 0.16, 32), M.black, 0, 0.08, 0], [new THREE.SphereGeometry(0.28, 28, 16, 0, 7, 0, H), M.led, 0, 0.16, 0], [box(0.1, 0.2, 0.5), M.soft, 0, 0.3, 0]]); beacon.position.set(3.3, 2.0, 0); node.add(beacon);
  return { node, parts: { tiles, beacon } };
}

/* A database table you can walk around. rows move by themselves. */
export function buildTable(M = jobMaterials(), { rows = 7, w = 7.2, name = 'Table', cols = 3 } = {}) {
  const node = new THREE.Group(), list = [], ids = [M.red, M.gold, M.pcb]; node.name = name;
  const head = part('TableHead', [[slab(rounded(w, 0.8, 0.12), 0.5, 0.05), M.black], [cyl(0.13, 0.08, 24), M.gold, -w / 2 + 0.5, 0, 0.26, H], ...Array.from({ length: cols - 1 }, (_, i) => [line(w * 0.18, 0.16), M.shell, -w / 2 + 1.4 + (i + 0.35) * ((w - 1) / (cols - 1)), 0, 0.27])]); node.add(head);
  for (let i = 0; i < rows; i++) { const r = part(`Row${i + 1}`, [[slab(rounded(w, 0.62, 0.1), 0.36, 0.04), M.shell], [slab(rounded(0.62, 0.4, 0.08), 0.1, 0.02), ids[i % 3], -w / 2 + 0.5, 0, 0.2], ...Array.from({ length: cols - 1 }, (_, c) => [line(w * (0.13 + ((i * 7 + c * 5) % 5) * 0.025), 0.13), c ? M.metal : M.black, -w / 2 + 1.4 + (c + 0.35) * ((w - 1) / (cols - 1)), 0, 0.19])]); r.position.y = -0.86 - i * 0.7; node.add(r); list.push(r); }
  return { node, parts: { head, rows: list } };
}

export const routeModels = { plug: buildPlug, page: buildPage, cursor: buildCursor, 'circuit-city': buildCity, gate: buildGate, 'exam-seat': buildSeat, 'proctor-wall': buildWall, table: buildTable };
