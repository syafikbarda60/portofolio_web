// All 3D elements, built from code. No downloads, no textures.
// Every builder returns { node, parts } and accepts a shared material set.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mix = (a, b, k) => a + (b - a) * k;
const H = Math.PI / 2;


export const rounded = (w, h, r, hole) => {
  const draw = (p, w, h, r) => {
    const x = w / 2, y = h / 2;
    p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    p.lineTo(x, y - r); p.absarc(x - r, y - r, r, 0, Math.PI / 2);
    p.lineTo(-x + r, y); p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    p.lineTo(-x, -y + r); p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return p;
  };
  const s = draw(new THREE.Shape(), w, h, r);
  if (hole) s.holes.push(draw(new THREE.Path(), ...hole));
  return s;
};
export const slab = (shape, depth, bevel = 0.02) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel,
    bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6,
  });
  return g.translate(0, 0, -(depth - bevel * 2) / 2);
};
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r, h, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);


export function makeMaterials() {
  const std = (name, color, roughness, metalness = 0, extra = {}) =>
    Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }), { name });
  return {
    shell: std('shell', '#ece8e0', 0.5),
    pcb: std('pcb', '#17332b', 0.55),
    metal: std('metal', '#c4c5c9', 0.28, 1),
    gold: std('gold', '#d3a443', 0.32, 1),
    black: std('black', '#141417', 0.45),
    red: std('red', '#c42d0f', 0.42),
    soft: std('soft', '#eeb44f', 0.7),
    leaf: std('leaf', '#4f8a3c', 0.6),
    soil: std('soil', '#5a3d2b', 0.85),
    lens: std('lens', '#1a0d12', 0.06, 0.6),
    led: std('led', '#ff4a22', 0.4, 0, { emissive: '#ff3a12', emissiveIntensity: 1.5 }),
  };
}

// Every part becomes one mesh per material, so the whole device stays light.
export const part = (name, items) => {
  const g = new THREE.Group(); g.name = name;
  const by = new Map();
  for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of items) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    const flat = geo.index ? geo.toNonIndexed() : geo;
    flat.applyMatrix4(m);
    if (!by.has(mat)) by.set(mat, []);
    by.get(mat).push(flat);
  }
  for (const [mat, list] of by) {
    const mesh = new THREE.Mesh(mergeGeometries(list), mat);
    mesh.name = `${name}_${mat.name}`;
    g.add(mesh);
  }
  return g;
};

export const group = (name, parts) => {
  const node = new THREE.Group(); node.name = name; node.add(...Object.values(parts));
  return { node, parts };
};
export const flat = (o) => { o.rotation.x = -H; return o; };   // lay a front-facing model on its back

/* Frontend: a browser window. Faces +z. "Widgets" can lift off the screen. */
export function buildBrowser(M = makeMaterials()) {
  const side = [[slab(rounded(0.52, 1.44, 0.06), 0.07, 0.015), M.shell, -1.1, -0.13, 0]];
  for (let i = 0; i < 5; i++) side.push([slab(rounded(i ? 0.34 : 0.22, 0.06, 0.028), 0.03, 0.006), i === 1 ? M.red : M.black, -1.1, 0.42 - i * 0.2, 0.045]);
  const made = group('BrowserWindow', {
    frame: part('Frame', [
      [slab(rounded(3, 2.1, 0.16), 0.13, 0.03), M.shell],
      [slab(rounded(2.84, 1.62, 0.08), 0.03, 0.006), M.black, 0, -0.14, 0.065],
      [slab(rounded(1.7, 0.15, 0.07), 0.03, 0.008), M.black, 0.2, 0.84, 0.065],
      ...[M.red, M.gold, M.pcb].map((c, i) => [cyl(0.055, 0.04, 24), c, -1.3 + i * 0.16, 0.84, 0.07, H]),
    ]),
    side: part('Sidebar', side),
    card: part('Card', [
      [slab(rounded(1.24, 0.62, 0.06), 0.1, 0.015), M.red, -0.13, 0.28, 0.01],
      [slab(rounded(0.7, 0.07, 0.03), 0.03, 0.006), M.shell, -0.28, 0.4, 0.07], [slab(rounded(0.44, 0.07, 0.03), 0.03, 0.006), M.shell, -0.41, 0.26, 0.07],
    ]),
    stat: part('Stat', [[slab(rounded(0.72, 0.62, 0.06), 0.07, 0.015), M.shell, 0.95, 0.28, 0], [cyl(0.2, 0.05, 40), M.gold, 0.95, 0.28, 0.05, H], [cyl(0.1, 0.06, 32), M.shell, 0.95, 0.28, 0.055, H]]),
    chart: part('Chart', [[slab(rounded(2.06, 0.7, 0.06), 0.05, 0.012), M.shell, 0.28, -0.5, 0]]),
  });
  // Bars keep their origin at the base, so scale.y makes them dance.
  made.bars = [0.2, 0.34, 0.26, 0.46, 0.38, 0.54, 0.44].map((h, i) => {
    const b = new THREE.Mesh(slab(rounded(0.16, h, 0.03), 0.09, 0.01).translate(0, h / 2, 0), i === 5 ? M.red : M.pcb);
    b.name = `Bar${i + 1}`; b.position.set(-0.5 + i * 0.26, -0.79, 0.05); made.parts.chart.add(b); return b;
  });
  for (const n of ['side', 'card', 'stat', 'chart']) made.parts[n].position.z = 0.11;
  return made;
}

/* API: a circuit layer with braces on its processor. Faces +z. */
export function buildApi(M = makeMaterials()) {
  const it = [
    [slab(rounded(3, 2.1, 0.16), 0.14, 0.02), M.pcb],
    [slab(rounded(1.2, 1.2, 0.08), 0.1, 0.02), M.black, 0, 0, 0.11],
  ];
  const brace = new THREE.CatmullRomCurve3([[0.2, 0.38], [0.07, 0.33], [0.06, 0.12], [-0.06, 0], [0.06, -0.12], [0.07, -0.33], [0.2, -0.38]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const tube = () => new THREE.TubeGeometry(brace, 48, 0.045, 10);
  
  for (let i = 0; i < 9; i++) {
    const o = -0.48 + i * 0.12;
    it.push([box(0.7, 0.022, 0.01), M.gold, 0.95, o, 0.073], [box(0.7, 0.022, 0.01), M.gold, -0.95, o, 0.073]);
    it.push([box(0.022, 0.34, 0.01), M.gold, o, 0.77, 0.073], [box(0.022, 0.34, 0.01), M.gold, o, -0.77, 0.073]);
  }
  for (const s of [-1, 1]) {
    for (const y of [-0.4, 0, 0.4]) it.push([box(0.24, 0.26, 0.17), M.metal, s * 1.37, y, 0.13], [box(0.02, 0.16, 0.09), M.black, s * 1.49, y, 0.13]);
    for (const y of [-0.8, 0.8]) it.push([box(0.4, 0.26, 0.07), M.black, s * 1.05, y, 0.1], [cyl(0.08, 0.14, 24), M.metal, s * 0.72, y, 0.13, H]);
    it.push([box(0.08, 0.08, 0.05), M.led, s * 1.36, 0.72, 0.09]);
  }
  return group('ApiLayer', {
    board: part('ApiBoard', it),
    left: part('BraceLeft', [[tube(), M.red, -0.36, 0, 0.18]]), right: part('BraceRight', [[tube(), M.red, 0.36, 0, 0.18, 0, 0, Math.PI]]),
    dots: part('Dots', [-0.12, 0, 0.12].map((x) => [cyl(0.035, 0.05, 20), M.shell, x, -0.02, 0.17, H])),
  });
}

/* Backend: a server. Stands on y, front faces +z. The two blades slide out. */
export function buildServer(M = makeMaterials()) {
  const blade = (name, y, port) => {
    const it = [
      [box(2.66, 0.3, 1.7), M.black, 0, y, 0.1], [box(2.7, 0.32, 0.05), M.black, 0, y, 0.97],
      [box(0.05, 0.22, 0.12), M.metal, 1.24, y, 1.03], [box(0.05, 0.22, 0.12), M.metal, port ? -0.72 : -1.24, y, 1.03],
      [box(0.07, 0.07, 0.02), M.led, 1.08, y + 0.05, 1.0], [box(0.07, 0.07, 0.02), M.gold, 0.95, y + 0.05, 1.0],
    ];
    for (let i = 0; i < 4; i++) it.push([box(0.32, 0.22, 0.03), M.metal, -0.42 + i * 0.36, y, 1.0], [box(0.24, 0.025, 0.02), M.black, -0.42 + i * 0.36, y - 0.05, 1.015]);
    if (port) it.push([box(0.3, 0.24, 0.05), M.metal, -1.12, y, 1.0], [box(0.2, 0.15, 0.02), M.black, -1.12, y, 1.03]);
    return part(name, it);
  };
  const ch = [
    [slab(rounded(3, 2.1, 0.16), 0.1, 0.03), M.shell, 0, 0.35, 0, -H], [slab(rounded(3, 2.1, 0.16), 0.1, 0.03), M.shell, 0, -0.35, 0, -H],
    [box(0.1, 0.64, 1.94), M.shell, -1.42, 0, 0], [box(0.1, 0.64, 1.94), M.shell, 1.42, 0, 0], [box(2.8, 0.64, 0.08), M.shell, 0, 0, -0.95],
  ];
  for (let i = 0; i < 9; i++) for (const x of [-1.475, 1.475]) ch.push([box(0.02, 0.36, 0.07), M.black, x, 0, -0.7 + i * 0.17]);
  return group('Server', { chassis: part('Chassis', ch), bladeA: blade('BladeA', 0.155, true), bladeB: blade('BladeB', -0.165, false) });
}

/* Data: three discs. Stands on y. */
export function buildDatabase(M = makeMaterials()) {
  const disc = (name, y, stripe) => {
    const p = [[0, -0.15], [0.96, -0.15], [1.01, -0.135], [1.025, -0.1], [1.025, 0.1], [1.01, 0.135], [0.96, 0.15], [0, 0.15]].map(([x, z]) => new THREE.Vector2(x, z));
    const it = [[new THREE.LatheGeometry(p, 72), M.shell, 0, y, 0], [cyl(1.03, 0.05, 72), stripe, 0, y - 0.05, 0], [cyl(0.8, 0.012, 64), M.black, 0, y + 0.15, 0], [cyl(0.74, 0.02, 64), M.shell, 0, y + 0.15, 0]];
    for (let i = 0; i < 3; i++) { const a = 0.1 + i * 0.13; it.push([cyl(0.03, 0.03, 16), i ? M.gold : M.led, Math.sin(a) * 1.02, y + 0.06, Math.cos(a) * 1.02, H, 0, 0]); }
    return part(name, it);
  };
  return group('Database', { top: disc('DiscTop', 0.35, M.red), middle: disc('DiscMiddle', 0, M.pcb), bottom: disc('DiscBottom', -0.35, M.black) });
}

/* Client: a phone. Faces +z. */
export function buildPhone(M = makeMaterials()) {
  const it = [
    [slab(rounded(1.1, 2.24, 0.2), 0.14, 0.035), M.black], [slab(rounded(1.0, 2.14, 0.16), 0.02, 0.004), M.shell, 0, 0, 0.066],
    [slab(rounded(0.3, 0.07, 0.034), 0.02, 0.004), M.black, 0, 0.96, 0.078],
    [slab(rounded(0.84, 0.5, 0.07), 0.05, 0.01), M.red, 0, 0.55, 0.09], [slab(rounded(0.4, 0.06, 0.028), 0.02, 0.004), M.shell, -0.16, 0.65, 0.12], [slab(rounded(0.56, 0.1, 0.04), 0.02, 0.004), M.shell, -0.08, 0.48, 0.12],
    [box(0.02, 0.28, 0.05), M.metal, 0.555, 0.35, 0],
  ];
  for (let i = 0; i < 6; i++) { const h = 0.12 + 0.24 * Math.abs(Math.sin(i * 1.3 + 0.4)); it.push([slab(rounded(0.09, h, 0.02), 0.04, 0.006), i === 3 ? M.red : M.pcb, -0.36 + i * 0.145, -0.22 + h / 2, 0.09]); }
  for (let i = 0; i < 3; i++) it.push([cyl(0.07, 0.03, 24), [M.pcb, M.gold, M.red][i], -0.33, -0.42 - i * 0.2, 0.08, H], [slab(rounded(0.52, 0.06, 0.028), 0.02, 0.004), M.black, 0.06, -0.42 - i * 0.2, 0.08]);
  return group('Phone', { phone: part('PhoneBody', it) });
}

/* Client: a laptop. Stands on y, screen faces +z. */
export function buildLaptop(M = makeMaterials()) {
  const keys = [[slab(rounded(2.5, 1.7, 0.14), 0.12, 0.03), M.shell], [slab(rounded(2.2, 0.8, 0.06), 0.02, 0.004), M.black, 0, 0.28, 0.056], [slab(rounded(0.8, 0.44, 0.05), 0.015, 0.003), M.metal, 0, -0.52, 0.058]];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) keys.push([box(0.15, 0.15, 0.03), r === 1 && c === 11 ? M.red : M.shell, -0.99 + c * 0.18, 0.55 - r * 0.18, 0.075]);
  const lid = [
    [slab(rounded(2.5, 1.62, 0.12), 0.08, 0.025), M.shell], [slab(rounded(2.38, 1.5, 0.07), 0.02, 0.004), M.black, 0, 0, 0.036],
    [slab(rounded(0.46, 1.26, 0.05), 0.03, 0.006), M.shell, -0.86, 0, 0.055], [slab(rounded(1.6, 0.54, 0.05), 0.04, 0.006), M.red, 0.24, 0.36, 0.06],
    [slab(rounded(0.76, 0.62, 0.05), 0.03, 0.006), M.shell, -0.18, -0.32, 0.055], [slab(rounded(0.76, 0.62, 0.05), 0.03, 0.006), M.pcb, 0.66, -0.32, 0.055],
    [slab(rounded(0.9, 0.08, 0.03), 0.02, 0.004), M.shell, 0, 0.42, 0.085],
  ];
  const base = flat(part('Keyboard', keys)), screen = part('Screen', lid);
  screen.position.set(0, 0.79, -1.02); screen.rotation.x = -0.24;
  return group('Laptop', { base, screen });
}

/* Deploy: shipping containers. Stand on y. */
export function buildContainers(M = makeMaterials()) {
  const crate = (name, mat, x, y, z) => {
    const it = [[box(2, 0.84, 0.86), mat, x, y, z]];
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) it.push([box(0.07, 0.72, 0.04), mat, x - 0.84 + i * 0.14, y, z + s * 0.44]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) it.push([box(0.08, 0.92, 0.08), M.metal, x + sx * 0.98, y, z + sz * 0.43]);
    for (const dz of [-0.26, -0.1, 0.1, 0.26]) it.push([cyl(0.018, 0.76, 10), M.metal, x + 1.03, y, z + dz]);
    for (const sy of [-1, 1]) it.push([box(2.04, 0.06, 0.94), M.metal, x, y + sy * 0.43, z]);
    return part(name, it);
  };
  return group('Containers', { red: crate('ContainerRed', M.red, 0, 0.46, 0.5), green: crate('ContainerGreen', M.pcb, 0, 0.46, -0.5), light: crate('ContainerLight', M.shell, 0, 1.38, 0) });
}

/* The hero object: database, server, API and browser as one tower. Stands on y. */
export function buildStack(M = makeMaterials()) {
  const wrap = (name, child) => { const g = new THREE.Group(); g.name = name; g.add(child); return g; };
  const browser = buildBrowser(M), api = buildApi(M), server = buildServer(M), database = buildDatabase(M);
  const parts = {
    browser: wrap('LayerFrontend', flat(browser.node)), api: wrap('LayerApi', flat(api.node)),
    server: wrap('LayerServer', server.node), database: wrap('LayerData', database.node),
  };
  const { node } = group('FullStack', parts);
  const home = { browser: 1.02, api: 0.76, server: 0.22, database: -0.74 };
  for (const n in parts) parts[n].position.y = home[n];
  return { node, parts, home, layers: { browser, api, server, database }, materials: M };
}

/* Client: a field sensor. Faces +z. */
export function buildNode(M = makeMaterials()) {
  const base = part('Base', [
    [slab(rounded(2.2, 3, 0.34, [1.98, 2.78, 0.24]), 0.6, 0.015), M.shell],
    [slab(rounded(2.2, 3, 0.34), 0.1, 0.03), M.shell, 0, 0, -0.33],
    [slab(rounded(0.7, 0.34, 0.12), 0.09), M.shell, 0, 1.6, -0.33],
    [cyl(0.23, 0.12, 6), M.black, 0, -1.56, 0],
    [cyl(0.19, 0.24), M.black, 0, -1.7, 0],
    [cyl(0.15, 0.1), M.metal, 0, -1.84, 0],
    ...[[-0.8, 1.2], [0.8, 1.2], [-0.8, -1.2], [0.8, -1.2]].map(([x, y]) => [cyl(0.07, 0.4, 16), M.shell, x, y, -0.08, H]),
  ]);

  const battery = part('Battery', [
    [cyl(0.24, 1.5), M.red], [cyl(0.225, 1.56), M.metal], [cyl(0.08, 1.64), M.metal],
    [box(0.62, 1.74, 0.05), M.black, 0, 0, -0.2],
    [box(0.4, 0.06, 0.34), M.black, 0, 0.86, -0.05], [box(0.4, 0.06, 0.34), M.black, 0, -0.86, -0.05],
  ]);

  const board = [[slab(rounded(1.78, 2.58, 0.12), 0.06, 0.006), M.pcb]];
  // Radio module with its shield and printed antenna.
  board.push([box(0.86, 1.16, 0.04), M.black, -0.12, 0.58, 0.05]);
  board.push([slab(rounded(0.76, 0.76, 0.04), 0.09, 0.015), M.metal, -0.12, 0.42, 0.11]);
  for (let i = 0; i < 6; i++) {
    board.push([box(0.025, 0.2, 0.012), M.gold, -0.43 + i * 0.125, 0.98, 0.076]);
    board.push([box(0.125, 0.025, 0.012), M.gold, -0.37 + i * 0.125, i % 2 ? 0.88 : 1.08, 0.076]);
  }
  for (let i = 0; i < 9; i++) for (const x of [-0.57, 0.33]) board.push([box(0.07, 0.045, 0.02), M.gold, x, 0.08 + i * 0.095, 0.045]);
  // Header rows.
  for (const x of [-0.78, 0.78]) {
    board.push([box(0.1, 1.9, 0.12), M.black, x, 0, 0.09]);
    for (let i = 0; i < 16; i++) board.push([box(0.03, 0.03, 0.22), M.gold, x, -0.87 + i * 0.116, 0.09]);
  }
  // Processor, regulator, connector, capacitors, small parts, traces.
  board.push([box(0.44, 0.44, 0.07), M.black, 0.1, -0.42, 0.065]);
  for (let i = 0; i < 7; i++) {
    const o = -0.165 + i * 0.055;
    board.push([box(0.022, 0.56, 0.02), M.metal, 0.1 + o, -0.42, 0.045], [box(0.56, 0.022, 0.02), M.metal, 0.1, -0.42 + o, 0.045]);
  }
  board.push([box(0.24, 0.17, 0.08), M.black, -0.42, -0.3, 0.07], [box(0.1, 0.3, 0.03), M.metal, -0.42, -0.3, 0.045]);
  board.push([slab(rounded(0.36, 0.13, 0.06), 0.3, 0.01), M.metal, 0, -1.2, 0.1, H]);
  for (const [x, y, r] of [[0.52, -0.82, 0.12], [0.24, -0.86, 0.085], [-0.5, -0.78, 0.12]]) {
    board.push([cyl(r, 0.2), M.metal, x, y, 0.13, H], [box(r * 2.2, r * 2.2, 0.03), M.black, x, y, 0.045]);
  }
  for (let i = 0; i < 14; i++) {
    const x = -0.55 + (i % 7) * 0.17, y = i < 7 ? -0.03 : -0.62 - (i % 3) * 0.03;
    board.push([box(0.05, 0.08, 0.035), M.black, x, y, 0.045], [box(0.05, 0.12, 0.02), M.metal, x, y, 0.04]);
  }
  for (let i = 0; i < 6; i++) board.push([box(0.014, 0.34 + i * 0.05, 0.004), M.gold, -0.24 + i * 0.05, -0.96 + i * 0.01, 0.034]);
  board.push([box(0.09, 0.09, 0.05), M.led, 0.55, 0.98, 0.055]);

  const lid = [
    [slab(rounded(2.2, 3, 0.34), 0.18, 0.05), M.shell],
    [cyl(0.56, 0.1, 64, 0.52), M.black, 0, 0.52, 0.12, H],
    [new THREE.TorusGeometry(0.44, 0.045, 16, 64), M.metal, 0, 0.52, 0.17],
    [new THREE.SphereGeometry(0.4, 40, 20, 0, Math.PI * 2, 0, H).scale(1, 0.4, 1), M.lens, 0, 0.52, 0.16, H],
    [slab(rounded(1.1, 0.07, 0.034), 0.03, 0.006), M.red, 0, -0.4, 0.095],
    [cyl(0.055, 0.05, 24), M.led, 0.76, 0.52, 0.1, H],
  ];
  for (let i = 0; i < 5; i++) lid.push([slab(rounded(0.9, 0.05, 0.024), 0.02, 0.004), M.black, 0, -0.68 - i * 0.12, 0.088]);

  const screws = [];
  for (const x of [-0.84, 0.84]) for (const y of [-1.24, 1.24]) {
    screws.push([cyl(0.1, 0.07, 28), M.metal, x, y, 0, H], [cyl(0.045, 0.5, 12), M.metal, x, y, -0.27, H], [box(0.14, 0.022, 0.01), M.black, x, y, 0.037, 0, 0, 0.6]);
  }

  const node = new THREE.Group(); node.name = 'SensorNode';
  const parts = {
    base, battery,
    board: part('Board', board), lid: part('Lid', lid), screws: part('Screws', screws),
    antenna: part('Antenna', [
      [cyl(0.1, 0.16, 6), M.gold, 0, 0.08, 0], [cyl(0.085, 0.2), M.black, 0, 0.26, 0],
      [cyl(0.075, 1.15, 24, 0.055), M.black, 0, 0.92, 0], [new THREE.SphereGeometry(0.055, 20, 12), M.black, 0, 1.495, 0],
    ]),
  };
  node.add(...Object.values(parts));
  // Home position of each part, and where it goes when the device opens up.
  const home = { base: [0, 0, 0], battery: [0, -0.1, -0.02], board: [0, 0, 0.2], lid: [0, 0, 0.39], screws: [0, 0, 0.5], antenna: [0.66, 1.5, 0] };
  const open = { base: [0, 0, -1.5], battery: [0, -0.1, -0.55], board: [0, 0, 0.45], lid: [0, 0, 1.75], screws: [0, 0, 2.5], antenna: [0.66, 1.75, -1.5] };
  const setOpen = (k, lift = {}) => {
    for (const n in parts) parts[n].position.fromArray(home[n].map((v, i) => mix(v, open[n][i], k)));
    for (const n in lift) parts[n].position.add(lift[n]);
  };
  setOpen(0);
  return { node, parts, materials: M, setOpen };
}

