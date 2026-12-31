// 3D elements for the two jobs. Every builder returns { node, parts, ... }. Units match models.js.
import * as THREE from 'three';
import { makeMaterials, part, group, slab, rounded, box, cyl, buildServer } from './models.js';

const H = Math.PI / 2;
export const C = { ink: '#141416', red: '#d2300e', gold: '#f2b13c', green: '#12463a', cream: '#f5f1e8' };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

/** The shared set, with painted gold in place of metal gold: these are machines, not jewellery. */
export function jobMaterials() { const M = makeMaterials(); M.gold = Object.assign(std(C.gold, { roughness: 0.5 }), { name: 'paintedGold' }); return M; }

/** A painted sign. lines: text rows, fitted to the width. bg null keeps it transparent. redraw() after fonts load. */
export function sign(lines, { w = 1024, h = 512, bg = null, fg = C.cream, ribs = null, align = 'left', pad = 0.05, max = 0.9 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const redraw = () => {
    const g = c.getContext('2d'); g.clearRect(0, 0, w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    if (ribs) { g.fillStyle = ribs; for (let x = 0; x < w; x += w / 14) g.fillRect(x, 0, w / 60, h); }
    let s = (h * max) / lines.length; const f = () => { g.font = `850 ${s}px Archivo, Arial, sans-serif`; g.fontStretch = 'expanded'; }; f();
    while (lines.some((l) => g.measureText(l).width > w * (1 - pad * 2)) && s > 10) { s -= 4; f(); }
    g.fillStyle = fg; g.textAlign = align; g.textBaseline = 'middle'; const x = align === 'left' ? w * pad : w / 2;
    lines.forEach((l, i) => g.fillText(l, x, h / 2 + (i - (lines.length - 1) / 2) * s * 0.94)); map.needsUpdate = true;
  };
  redraw(); return { map, redraw };
}

/* The inside of a shipping container: 13.5 wide, 7.2 high, open towards the camera. */
export function buildRoom(M = jobMaterials()) {
  const W = 13.5, T = 7.2, D = 11, wall = std('#b8270a', { roughness: 0.8 }), wood = std('#8a5f41', { roughness: 0.85 }), gap = std('#4e3423'), it = [], fl = [];
  it.push([box(W, T, 0.1), wall, 0, T / 2, -4.6], [box(0.1, T, D), wall, -W / 2, T / 2, 0.9], [box(0.1, T, D), wall, W / 2, T / 2, 0.9], [box(W, 0.1, D), wall, 0, T, 0.9]);
  for (let x = -W / 2 + 0.3; x < W / 2; x += 0.6) it.push([box(0.26, T, 0.12), wall, x, T / 2, -4.5]);
  for (let z = -4.2; z < 6.2; z += 0.6) for (const s of [-1, 1]) it.push([box(0.14, T, 0.26), wall, s * (W / 2 - 0.06), T / 2, z]);
  for (let z = -4; z < 6; z += 1.2) it.push([box(W, 0.14, 0.14), M.black, 0, T - 0.1, z]);
  fl.push([box(W, 0.1, D), gap, 0, -0.08, 0.9]); for (let i = 0; i < 18; i++) fl.push([box(0.71, 0.08, D), wood, -W / 2 + 0.375 + i * 0.75, 0, 0.9]);
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff3d8', emissive: '#ffe2ab', emissiveIntensity: 0, name: 'lamp' });
  const made = group('ContainerRoom', { walls: part('Walls', it), floor: part('Floor', fl), lamps: part('Lamps', [-3.4, 3.4].flatMap((x) => [[box(0.36, 0.1, 4.2), lamp, x, T - 0.24, 0.2]])) });
  return { ...made, lamp };
}

/* The company website as an object. Blocks start scattered and grey, then find their place. */
export function buildSite(M = jobMaterials()) {
  const frame = part('SiteFrame', [
    [slab(rounded(5.2, 3.7, 0.2), 0.2, 0.05), M.shell], [slab(rounded(4.96, 3.12, 0.1), 0.04, 0.01), M.black, 0, -0.18, 0.1],
    [slab(rounded(3, 0.2, 0.09), 0.04, 0.01), M.black, 0.3, 1.6, 0.1], ...[M.red, M.gold, M.pcb].map((m, i) => [cyl(0.08, 0.05, 24), m, -2.3 + i * 0.24, 1.6, 0.11, H]),
    [box(0.16, 1.9, 0.12), M.metal, -1.7, -2.5, -0.1], [box(0.16, 1.9, 0.12), M.metal, 1.7, -2.5, -0.1],
  ]);
  const defs = [['Menu', 0, 1.18, 4.7, 0.3, C.cream], ['Hero', -0.78, 0.2, 3.14, 1.42, C.green], ['Story', 1.62, 0.55, 1.46, 0.72, C.gold], ['Contact', 1.62, -0.2, 1.46, 0.62, C.red]];
  const parts = { frame }, blocks = defs.map(([name, x, y, w, h, color]) => {
    const m = new THREE.Mesh(slab(rounded(w, h, 0.07), 0.14, 0.03), std('#77777d')); m.name = `Block${name}`; const lineM = std(name === 'Menu' || name === 'Story' ? C.ink : C.cream);
    const line = (lw, lx, ly, lh = 0.07) => { const l = new THREE.Mesh(slab(rounded(lw, lh, lh * 0.45), 0.03, 0.006), lineM); l.position.set(lx, ly, 0.08); m.add(l); };
    if (name === 'Menu') [-1.9, -0.3, 0.5, 1.3].forEach((q, i) => line(i ? 0.5 : 0.7, q, 0)); else if (name !== 'Hero') { line(w * 0.6, -w * 0.12, h * 0.2); line(w * 0.4, -w * 0.22, -h * 0.02); line(w * 0.5, -w * 0.17, -h * 0.24); }
    parts[name] = m; return { m, x, y, color: new THREE.Color(color) };
  });
  const made = group('CompanySite', parts);
  blocks.forEach((b) => { b.m.position.set(b.x, b.y, 0.18); b.m.material.color.copy(b.color); });
  return { ...made, blocks, slots: [[-1.62, -1.12], [0, -1.12], [1.62, -1.12]], slot: [1.46, 0.94] };
}

/* Something to publish: a crate that turns into a card on the site. Unit box, scale it. */
export function buildCrate(text, bg, fg) {
  const s = sign([text], { w: 768, h: 494, bg, fg, ribs: 'rgba(0,0,0,.12)', align: 'center', max: 0.34, pad: 0.1 }), side = std(bg), face = std('#ffffff', { map: s.map });
  const node = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [side, side, side, side, face, side]); node.name = `Crate${text}`; node.add(mesh); return { node, mesh, redraw: s.redraw };
}

/* A gold badge with a tick: "published". */
export function buildBadge(M = jobMaterials()) {
  return group('PublishedBadge', { badge: part('Badge', [[cyl(0.24, 0.07, 48), M.gold, 0, 0, 0, H], [box(0.07, 0.17, 0.05), M.black, -0.075, -0.035, 0.04, 0, 0, 0.75], [box(0.07, 0.29, 0.05), M.black, 0.045, 0.005, 0.04, 0, 0, -0.6]]) });
}

/* Conveyor belt, 10 long. Move `bars` along x to run it. */
export function buildConveyor(M = jobMaterials()) {
  const it = [[slab(rounded(10, 0.42, 0.2), 1.3, 0.03), M.black, 0, -0.21, 0], [box(9.7, 0.14, 0.08), M.gold, 0, -0.2, 0.69], [box(9.7, 0.14, 0.08), M.gold, 0, -0.2, -0.69]];
  for (let i = 0; i < 6; i++) for (const z of [-0.5, 0.5]) it.push([box(0.12, 0.6, 0.12), M.metal, -4.4 + i * 1.76, -0.62, z]);
  for (let i = 0; i < 11; i++) it.push([cyl(0.07, 0.03, 16), M.metal, -4.5 + i * 0.9, -0.2, 0.74, H]);
  const bars = new THREE.Group(); bars.name = 'BeltBars'; const g = box(0.05, 0.02, 1.2), m = std('#3a3a40'); for (let i = 0; i < 19; i++) { const b = new THREE.Mesh(g, m); b.position.set(-4.6 + i * 0.5, 0.005, 0); bars.add(b); }
  return group('Conveyor', { belt: part('Belt', it), bars });
}

/* The publishing press. head.position.y = 0 is up, -0.72 hits the crate. */
export function buildPress(M = jobMaterials()) {
  const head = part('PressHead', [[cyl(0.13, 1.5, 24), M.metal, 0, 2.75, 0], [slab(rounded(1.24, 0.34, 0.08), 0.95, 0.03), M.red, 0, 1.92, 0], [box(1.0, 0.08, 0.76), M.black, 0, 1.72, 0]]);
  return group('PublishingPress', { frame: part('PressFrame', [
    [box(0.22, 3.4, 0.4), M.gold, -0.92, 1.2, 0], [box(0.22, 3.4, 0.4), M.gold, 0.92, 1.2, 0], [slab(rounded(2.3, 0.6, 0.12), 0.8, 0.04), M.gold, 0, 3.0, 0], [cyl(0.24, 0.26, 32), M.black, 0, 2.66, 0], [box(0.1, 0.1, 0.05), M.led, -0.8, 3.05, 0.42], [box(0.1, 0.1, 0.05), M.led, 0.8, 3.05, 0.42],
  ]), head });
}

/* Ceiling crane. Move `trolley` along x, set the drop with setDrop(length). */
export function buildCrane(M = jobMaterials()) {
  const trolley = new THREE.Group(); trolley.name = 'Trolley';
  const body = part('TrolleyBody', [[slab(rounded(0.9, 0.36, 0.08), 0.6, 0.03), M.gold], [cyl(0.12, 0.7, 24), M.metal, -0.28, 0.16, 0, H], [cyl(0.12, 0.7, 24), M.metal, 0.28, 0.16, 0, H]]);
  const rope = new THREE.Mesh(cyl(0.025, 1, 10).translate(0, -0.5, 0), M.black), hook = part('Magnet', [[cyl(0.3, 0.16, 40), M.red, 0, 0.02, 0], [cyl(0.24, 0.06, 40), M.metal, 0, -0.08, 0], [cyl(0.08, 0.24, 20), M.metal, 0, 0.18, 0]]);
  trolley.add(body, rope, hook); const setDrop = (d) => { rope.scale.y = Math.max(0.05, d - 0.2); hook.position.y = -d; }; setDrop(1.4);
  return { ...group('Crane', { rail: part('Rail', [[box(13, 0.2, 0.3), M.black, 0, 0.42, 0]]), trolley }), setDrop };
}

/* Feed mill hall: 9 wide. The front wall carries the job title. */
export function buildFactory(M = jobMaterials()) {
  const wall = std('#ece6d8'), roof = std('#0d2f27'), it = [[box(9, 3, 2.6), wall, 0, 1.5, 0], [box(9.2, 0.3, 2.8), roof, 0, 0.15, 0]], glass = new THREE.MeshStandardMaterial({ color: '#33443f', emissive: '#ffc861', emissiveIntensity: 0, roughness: 0.3, name: 'windows' }), win = [];
  for (let i = 0; i < 5; i++) { const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.lineTo(0.9, 0); s.lineTo(0.9, 0.95); s.closePath(); it.push([slab(s, 2.6, 0.01), roof, -3.6 + i * 1.8, 3, 0]); win.push([box(0.04, 0.62, 2.2), glass, -2.68 + i * 1.8, 3.42, 0]); }
  it.push([cyl(0.28, 2.2, 28, 0.24), M.red, 3.7, 4.2, -0.7], [cyl(0.26, 0.2, 28), M.shell, 3.7, 4.9, -0.7]);
  return { ...group('FeedMill', { hall: part('Hall', it), windows: part('Windows', win) }), glass };
}

/* Three feed silos. */
export function buildSilos(M = jobMaterials()) {
  const one = (name, x, z, h, m) => { const it = [[cyl(0.82, h, 48), m, 0, h / 2 + 0.6, 0], [new THREE.ConeGeometry(0.88, 0.6, 48), M.shell, 0, h + 0.9, 0], [cyl(0.3, 0.5, 40, 0.82), m, 0, 0.35, 0], [cyl(0.12, 0.14, 16), M.black, 0, h + 1.2, 0]];
    for (let y = 1; y < h + 0.5; y += 0.42) it.push([new THREE.TorusGeometry(0.825, 0.022, 6, 56), M.black, 0, y, 0, H]); for (let i = 0; i < 4; i++) { const a = i * H + 0.78; it.push([box(0.1, 0.8, 0.1), M.metal, Math.cos(a) * 0.7, 0.4, Math.sin(a) * 0.7]); }
    const p = part(name, it); p.position.set(x, 0, z); return p; };
  return group('Silos', { a: one('SiloA', -1.8, 0, 3.4, M.gold), b: one('SiloB', 0, -0.2, 4.1, M.shell), c: one('SiloC', 1.8, 0, 3.0, M.red) });
}

/* A network node on a post. Its lamp has its own material. */
export function buildNetNode(M = jobMaterials()) {
  const lamp = new THREE.MeshBasicMaterial({ color: '#3b2a22', toneMapped: false, name: 'nodeLamp' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), lamp); bulb.name = 'Bulb'; bulb.position.set(0, 1.86, 0);
  return { ...group('NetworkNode', { body: part('NodeBody', [
    [cyl(0.32, 0.1, 32), M.black, 0, 0.05, 0], [cyl(0.06, 1, 16), M.metal, 0, 0.55, 0], [slab(rounded(0.78, 0.62, 0.1), 0.42, 0.04), M.shell, 0, 1.25, 0], [slab(rounded(0.62, 0.2, 0.04), 0.03, 0.008), M.black, 0, 1.16, 0.21],
    ...[-0.2, 0, 0.2].map((x) => [box(0.12, 0.1, 0.03), M.metal, x, 1.15, 0.23]), [cyl(0.03, 0.62, 10), M.black, -0.3, 1.8, 0], [cyl(0.03, 0.62, 10), M.black, 0.3, 1.8, 0], [cyl(0.1, 0.16, 24), M.black, 0, 1.64, 0],
  ]), bulb }), lamp };
}

/* Latency as a thing you can see: a tower of discs. setLevel(0..1). */
export function buildLatency(M = jobMaterials()) {
  const discs = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(cyl(0.36, 0.17, 40), i < 3 ? M.pcb : i < 6 ? M.gold : M.red); m.name = `Disc${i + 1}`; m.position.y = i * 0.22; return m; });
  const node = new THREE.Group(); node.name = 'LatencyTower'; node.add(...discs);
  return { node, parts: { discs }, setLevel: (k, t = 0) => discs.forEach((d, i) => { const s = Math.min(1, Math.max(0, k * 9 - i)); d.visible = s > 0.01; d.scale.set(s, 1, s); d.position.x = Math.sin(t * 9 + i) * 0.035 * k; }) };
}

/* Two stacked servers. */
export function buildRack(M = jobMaterials()) {
  const a = buildServer(M), b = buildServer(M); a.node.position.y = 0.42; b.node.position.y = 1.3; return group('Rack', { lower: a.node, upper: b.node });
}

export const jobModels = { room: buildRoom, site: buildSite, conveyor: buildConveyor, press: buildPress, crane: buildCrane, badge: buildBadge, factory: buildFactory, silos: buildSilos, 'network-node': buildNetNode, latency: buildLatency, rack: buildRack };
