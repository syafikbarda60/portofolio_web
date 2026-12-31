// "Ride the request": one 3D scene for the whole page.
// Scroll drives the journey. Time drives the small life inside each object.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMaterials, buildStack, buildPhone, buildNode, buildContainers } from './models.js';
import { buildProject } from './project-models.js';
import { createFlight } from './field-flight.js';
import { createJobs } from './jobs-scene.js';
import { createCrew } from './crew-scene.js';
import { createRoute } from './route-scene.js';
import { createFinale } from './finale-scene.js';
import { buildPlug } from './route-models.js';
import { word } from './letters.js';
import { frameCamera } from './framing.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const bounce = (k) => {               // 0 to 1, landing with two rebounds
  k = clamp(k); const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
};
const back = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };   // overshoot

// x: share of half the screen width. y: scene units. r: rotation. s: scale. m: [y, scale factor] on phones.
const POSES = [
  { x: 0.24, y: -0.3, r: [0.5, 0.68, 0], s: 1.05, m: [0.25, 0.5] },   // hero (phones: up, clear of the copy)
  { x: 0.52, y: -0.3, r: [0.38, -0.5, 0], s: 1.08, m: [0.12, 0.52] },   // about: power on, right of the giant words
  { x: 0.24, y: -0.1, r: [0.78, 0.5, 0], s: 1.45, m: [0.55, 0.52] },   // capabilities: the dive
  { x: 0, y: -3.7, r: [0.62, 0.6, 0], s: 1.0, m: [-4.7, 0.62] },      // work: launch pad
  { x: 0, y: 0, r: [0.12, 0.5, 0], s: 0.34, m: [0, 0.62] },            // experience: in the field
  { x: 0.24, y: -0.3, r: [0.5, 0.6, 0], s: 1.05, m: [0.15, 0.54] },     // contact
];
/* The visitor's parcel: a shipping label with their name and a barcode made from it. */
export const barcode = (name) => {                       // bar widths, the same for the same name
  let h = 2166136261; for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return Array.from({ length: 44 }, () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1; return 1 + ((h >>> 9) & 3); });
};
function drawLabel(c, name) {
  const g = c.getContext('2d'); g.fillStyle = '#f5f1e8'; g.fillRect(0, 0, 1024, 440);
  g.fillStyle = '#d2300e'; g.fillRect(0, 0, 1024, 64);
  g.fillStyle = '#f5f1e8'; g.font = '700 38px Archivo, Arial, sans-serif'; g.fillText('REQUEST FROM', 40, 46);
  g.fillStyle = '#141416'; let size = 190; const font = () => (g.font = `800 ${size}px Archivo, Arial, sans-serif`);
  font(); while (g.measureText(name).width > 940 && size > 40) { size -= 6; font(); }
  g.textBaseline = 'middle'; g.fillText(name, 40, 196); g.textBaseline = 'alphabetic';
  let x = 40; barcode(name).forEach((w, i) => { if (i % 2 === 0) g.fillRect(x, 318, w * 8, 88); x += w * 8 + 1; });
}

const LAYERS = ['browser', 'api', 'server', 'database'];
const GAP = 5.2;                      // distance between layers during the dive
const FIELD = [[-4.6, 0.6], [-3.2, 3.4], [-5.9, 5.6], [-1.6, 5.8], [-1.9, 1.1], [-0.3, 8.0], [3.1, 4.9], [5.6, 6.6], [6.3, 2.9], [3.7, 0.9], [8.6, 5.0]];
const HUB = [1.0, 2.7];

/**
 * canvas    fixed, full-screen, transparent <canvas>
 * sections  six elements in scroll order: hero, about, capabilities, work, experience, contact
 * projects  [{ slug, domain, title, dark }], one 3D object each, see project-models.js. domain: 'web', 'iot' or 'app'
 *           title becomes 3D letters in the work section; dark: true for ink letters on a light world
 * name      two words for the hero, as 3D letters. null leaves the HTML heading alone
 * route     true: sections[2] plays as one sticky trip through the system. It and the work section are pulled up by 100vh
 * finale    true: sections[5] is the room behind the red door, also pulled up by 100vh
 * stats     four numbers for the flight in the experience section, such as ['11', '44', '3', '2']
 * tools     names for the wall of tools; missing names become plain tiles
 * jobs      the element of the two-jobs section. It must be pulled up by 100vh so that it starts when the flight ends
 * jobTitles painted on the container wall and on the factory
 * crew      the element of the "outside the job" section, also pulled up by 100vh. crewOptions: { newUnit, years }
 * inset     height of the page header in px: scenes are framed below it
 * onInside  called with true from the moment the camera is inside the container until the jobs section ends
 * onTurn    called with a float: 2.3 means project 2 is leaving and 3 is 30% in
 * onProject called with the index of the project in front
 */
export function createStackScene({ canvas, sections, projects = [], stats = ['11', '44', '3', '2'], tools = [], jobs = null, jobTitles = ['Web Developer Intern', 'IT Support Specialist'], crew = null, crewOptions = {}, inset = 64, name = null, route = false, routeOptions = {}, finale = false, onProject, onTurn, onInside }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const key = new THREE.DirectionalLight('#fff3e6', 2.6); key.position.set(-4, 6, 7);
  const rim = new THREE.DirectionalLight('#ffffff', 1.6); rim.position.set(6, 2, -4);
  scene.add(key, rim);

  const M = makeMaterials(), { node, parts, home, layers } = buildStack(M);
  const float = new THREE.Group(); float.add(node); scene.add(float);
  const sphere = (r) => new THREE.SphereGeometry(r, 16, 12);

  /* Layer details for the dive. */
  const runners = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(sphere(0.055), M.led); layers.api.node.add(m); return m; });
  const records = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), M.red, 54); records.frustumCulled = false; layers.database.node.add(records);

  /* Projects. */
  const things = projects.slice(0, FIELD.length).map((p) => {
    const made = buildProject(p.slug, M), pivot = new THREE.Group(); pivot.add(made.node); scene.add(pivot);
    return { ...made, pivot, kick: 0, hop: 0 };
  });
  const count = things.length;

  /* Field. */
  const ground = new THREE.Group(); scene.add(ground);
  const pts = [], cols = [];
  const seg = (x1, y1, x2, y2) => { for (const [x, y] of [[x1, y1], [x2, y2]]) { pts.push(x, y, 0); cols.push(1, 1, 1, 0.5 * clamp(1 - Math.hypot(x, y - 2) / 19)); } };
  for (let i = -17; i <= 17; i++) for (let j = -17; j < 17; j++) { seg(i * 1.1, j * 1.1, i * 1.1, j * 1.1 + 1.1); seg(j * 1.1, i * 1.1, j * 1.1 + 1.1, i * 1.1); }
  const gridMat = new THREE.LineBasicMaterial({ color: '#141416', transparent: true, vertexColors: true });
  ground.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)).setAttribute('color', new THREE.Float32BufferAttribute(cols, 4)), gridMat));
  const pad = buildContainers(M); pad.parts.light.visible = false; pad.node.scale.setScalar(0.62); pad.node.rotation.set(Math.PI / 2, 0.5, 0);
  const hub = new THREE.Group(); hub.position.set(HUB[0], HUB[1], 0); hub.add(pad.node); ground.add(hub);
  const hubTop = new THREE.Vector3(HUB[0], HUB[1], 1.7);
  const links = FIELD.slice(0, count).map(([x, y]) => {
    const a = new THREE.Vector3(x, y, 0.8), m = a.clone().lerp(hubTop, 0.5); m.z += 1.5;
    const curve = new THREE.QuadraticBezierCurve3(a, m, hubTop), geo = new THREE.TubeGeometry(curve, 40, 0.022, 5);
    const line = new THREE.Mesh(geo, M.red), pulse = new THREE.Mesh(sphere(0.09), M.led);
    const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 48), new THREE.MeshBasicMaterial({ color: '#d2300e', transparent: true })); shock.position.set(x, y, 0.02);
    ground.add(line, pulse, shock); return { curve, line, pulse, shock, total: geo.index.count };
  });

  const flight = createFlight({ ground, field: FIELD, things, projects, M, stats, tools });
  let trip = null, tripP = 0, end = null, endP = 0;
  let inside = false, work = null, jobP = 0, club = null, crewP = 0;

  /* The name in the hero, and the title of every project, as real letters. */
  const cream = new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.55 }), ink = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.5 });
  const names = name ? name.split(' ').slice(0, 2).map((w) => { const q = word(w, cream, { depth: 0.3 }); q.list.forEach((l) => { l.push = 0; l.hop = 0; }); scene.add(q.g); return q; }) : [];
  const heads = projects.map((p) => (p.title ? { text: p.title, dark: p.dark } : null));
  const headOf = (n) => { const h = heads[n]; if (h && !h.w) { h.w = word(h.text, h.dark ? ink : cream, { depth: 0.26 }); scene.add(h.w.g); } return h?.w; };
  /* A torch for the dark, a plug for the cable, and the power light that the camera dives into. */
  const torch = new THREE.SpotLight('#ffe7bf', 0, 0, 0.2, 0.55, 0), torchAt = new THREE.Vector3(2, 0, 0); torch.position.set(0, 0, 11); scene.add(torch, torch.target);
  const plugEnd = buildPlug(M).node, lampMat = new THREE.MeshBasicMaterial({ color: '#f2b13c', toneMapped: false }), power = new THREE.Mesh(new THREE.CircleGeometry(0.085, 40), lampMat); scene.add(plugEnd); power.position.set(1.02, 0.155, 1.035); parts.server.add(power);

  /* Cable, sparks, connected clients. */
  const cable = new THREE.Mesh(new THREE.BufferGeometry(), M.red); cable.frustumCulled = false; scene.add(cable);
  const sparks = Array.from({ length: 36 }, (_, i) => {
    const m = new THREE.Mesh(sphere(0.03 + (i % 4) * 0.018), i % 3 ? M.led : M.gold), a = i * 2.4, up = 0.25 + ((i * 37) % 100) / 80;
    m.userData.dir = new THREE.Vector3(Math.cos(a) * 1.1 - 0.5, up, Math.sin(a) + 0.7).multiplyScalar(0.8 + ((i * 53) % 100) / 70); scene.add(m); return m;
  });
  const clients = [{ g: buildPhone(M).node, side: -1, s: 0.62 }, { g: buildNode(M).node, side: 1, s: 0.46 }].map((c) => {
    const pivot = new THREE.Group(); pivot.add(c.g); scene.add(pivot);
    const line = new THREE.Mesh(new THREE.BufferGeometry(), M.red), dots = [0, 1, 2].map(() => new THREE.Mesh(sphere(0.08), M.led));
    line.frustumCulled = false; scene.add(line, ...dots); return { ...c, pivot, line, dots };
  });

  /* Parcel. */
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 1024; labelCanvas.height = 440;
  const labelMap = new THREE.CanvasTexture(labelCanvas); labelMap.colorSpace = THREE.SRGBColorSpace; labelMap.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: labelMap, roughness: 0.6 });
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.33, 1, 0.42), [M.red, M.red, M.red, M.red, face, face]); scene.add(parcel);
  const YOU = [1.5, -0.7], youCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(YOU[0], YOU[1], 0.7), new THREE.Vector3(1.25, 0.9, 2.6), hubTop);
  const youLine = new THREE.Mesh(new THREE.TubeGeometry(youCurve, 40, 0.045, 6), M.red), youDot = new THREE.Mesh(sphere(0.13), M.led); ground.add(youLine, youDot);
  let visitor = '', drop = 1;
  const setVisitor = (name) => { visitor = (name || '').trim() || 'Guest'; drawLabel(labelCanvas, visitor); labelMap.needsUpdate = true; };
  setVisitor(''); document.fonts?.load('800 100px Archivo').then(() => setVisitor(visitor), () => {});

  // Later scenes are built in a quiet moment, with their shaders compiled, so that no transition stutters.
  const asked = new Set(); let gone = false;
  const ready = (s) => { renderer.compile(s.scene, s.camera); return s; };
  const soon = (id, make) => { if (asked.has(id)) return; asked.add(id); const run = () => { if (!gone) make(); }; if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 700 }); else setTimeout(run, 60); };

  /* Measuring. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 1, HH = 1, halfW = 1, small = false, fit = 1, geom = [], jobGeom = null, crewGeom = null;
  const measure = () => {
    W = canvas.clientWidth || 1; HH = canvas.clientHeight || 1; small = W < 760 || W / HH < 0.85;   // portrait tablets take the phone layout
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(W, HH, false);
    camera.aspect = W / HH; camera.updateProjectionMatrix();
    halfW = Math.tan(Math.PI / 12) * 12 * camera.aspect; fit = clamp(camera.aspect / 1.55, 0.62, 1);
    geom = sections.map((s) => { const b = s.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height }; });
    if (jobs) { const b = jobs.getBoundingClientRect(); jobGeom = { top: b.top + scrollY, h: b.height }; }
    if (crew) { const b = crew.getBoundingClientRect(); crewGeom = { top: b.top + scrollY, h: b.height }; }
  };
  const sizer = new ResizeObserver(measure); sizer.observe(canvas); sizer.observe(document.body); measure();

  /* Pointer: the scene leans towards it, and a tap makes an object jump. */
  const mouse = new THREE.Vector2(), lean = new THREE.Vector2(), ray = new THREE.Raycaster(), tap = new THREE.Vector2();
  const onMove = (e) => mouse.set(e.clientX / W - 0.5, e.clientY / HH - 0.5);
  let towerKick = 0, ending = false;
  const onTap = (e) => {
    if (calm.matches || e.target.closest?.('a,button,input,textarea')) return;
    tap.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / HH) * 2);
    if (end && ending) { ray.setFromCamera(tap, end.camera); const picks = end.picks(), h = ray.intersectObjects(picks, true)[0]; if (h) end.kick(picks.find((q) => { let o = h.object; while (o) { if (o === q) return true; o = o.parent; } return false; })); return; }
    ray.setFromCamera(tap, camera);
    if (now.u < 1) { const all = names.flatMap((q) => q.list), h = ray.intersectObjects(all.map((l) => l.m))[0]; if (h) { all.find((l) => l.m === h.object).hop = 1; return; } }
    const hit = ray.intersectObjects([float, ...things.filter((o) => o.pivot.visible).map((o) => o.pivot)], true)[0];
    if (!hit) return;
    const o = things.find((x) => { let q = hit.object; while (q) { if (q === x.pivot) return true; q = q.parent; } return false; });
    if (o) o.kick = 1; else towerKick = 1;
  };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('click', onTap);

  // u runs 0 to 5 across the sections. q[i] runs 0 to 1 inside a tall section.
  const target = () => {
    const y = scrollY; let u = 0;
    const g = geom.map((b, i) => (route && i === 3 ? { top: b.top + HH, h: b.h - HH } : b));   // the first screen of the work section is its entrance
    for (let i = 1; i < g.length; i++) if (route && i === 2) u += y > g[2].top + 1 ? 1 : 0; else if (!(finale && i === 5)) u += clamp((y + HH - g[i].top) / HH);
    return { u: calm.matches ? Math.round(u) : u, trip: route ? (y - g[2].top) / Math.max(1, g[2].h - HH) : 1, end: finale ? (y - g[5].top) / Math.max(1, g[5].h - HH) : -1, q: g.map((g) => (g.h > HH + 4 ? clamp((y - g.top) / (g.h - HH)) : 0)), past: geom[4] ? y >= geom[4].top + geom[4].h - (jobs ? HH : 2) : false, job: jobGeom ? (y - jobGeom.top) / Math.max(1, jobGeom.h - HH) : 1, crew: crewGeom ? (y - crewGeom.top) / Math.max(1, crewGeom.h - HH) : 1 };
  };
  let now = target(), last = 0, shown = -1, frame = 0, seen = true, born = calm.matches || now.u > 0.3 ? -99 : null, speed = 0;
  const near = (i) => clamp(1 - Math.abs(now.u - i));
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), quat = new THREE.Quaternion(), quat2 = new THREE.Quaternion(), eul = new THREE.Euler(), mat = new THREE.Matrix4();
  const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0.25, 0));
  const spot = (p) => (small ? [0, p.m[0], p.s * p.m[1]] : [p.x * halfW, p.y, p.s * fit]);

  const tick = (ms) => {
    frame = requestAnimationFrame(tick);
    const sec = ms / 1000, dt = Math.min(0.05, sec - last); last = sec;
    if (born === null) born = sec;
    const age = sec - born, t = calm.matches ? 0.6 : sec;
    const goal = target(), k = calm.matches ? 1 : 1 - Math.exp(-dt * 7), before = now.u;
    now.u = mix(now.u, goal.u, k); now.q = now.q.map((a, i) => mix(a, goal.q[i], k));
    // Inside the trip nothing of the main scene shows, so it can wait at the right place for the way out.
    const touring = route && goal.trip < 1 && (goal.trip > 0.03 || (goal.trip > 0 && (tripP > 0.001 || now.q[1] > 0.99 || calm.matches)));
    if (touring) { now.u = goal.trip < 0.5 ? 1 : 2; now.q[1] = 1; now.q[2] = 1; }
    const past = goal.past, regrow = past ? ease((now.u - 4.05) / 0.7) : 1;   // after the container everything grows back from nothing
    speed = mix(speed, dt ? (now.u - before) / dt : 0, 0.1);
    lean.lerp(mouse, k * 0.5);
    camera.position.set(lean.x * 1.1, -lean.y * 0.7, 12); camera.lookAt(0, 0, 0); camera.near = 0.1;
    towerKick = Math.max(0, towerKick - dt * 1.1);

    /* Power: the tower is dark until the cable is in. */
    const [Q0, Q1, Q2, Q3] = route ? [0.26, 0.16, 0.44, 0.08] : [0, 0.35, 0.36, 0.08], plug = (route ? 0.35 : 0.55) * ease((now.u - 0.45) / 0.5) + (route ? 0.15 * ease(now.q[1] / 0.26) : 0) + (route ? 0.5 : 0.45) * ease((now.q[1] - Q0) / Q1);
    const off = now.u > 1.5 ? 0 : ease((now.u - 0.35) * 2.5) * (1 - ease((now.q[1] - Q2) / Q3));
    const flash = Math.exp(-(((now.q[1] - Q2 - 0.08) / 0.07) ** 2)) * near(1);
    scene.environmentIntensity = mix(0.62, 0.05, off) + flash * 1.2; key.intensity = mix(2.6, 0.12, off) + flash * 3; rim.intensity = mix(1.6, 0.9, off);
    M.led.emissiveIntensity = (1.6 + (calm.matches ? 0 : Math.sin(t * 7) * 0.9)) * (1 - off) + flash * 5;

    torch.intensity = off * 7 * near(1); if (small || calm.matches) v.set(Math.sin(t * 0.8) * halfW * 0.8, small ? 0.5 + Math.cos(t * 0.6) * 0.8 : 0, 0); else v.set(mouse.x * 2 * halfW, -mouse.y * 6.4, 0); torchAt.lerp(v, k); torch.target.position.copy(torchAt); torch.position.set(torchAt.x * 0.25, torchAt.y * 0.25 + 1, 11);
    lampMat.color.set('#f2b13c').multiplyScalar(1 - off * 0.99); power.visible = route; power.scale.setScalar(1 + flash * 0.8);

    /* Ground. */
    const tilt = ease(now.u - 3) * (1 - ease(now.u - 4));
    ground.visible = tilt > 0.01 && !past; ground.rotation.x = -1.32 * tilt;
    ground.position.set(0, mix(1, small ? -2.4 : -2.9, tilt), -3); ground.scale.setScalar(small ? 0.62 : 1); gridMat.opacity = tilt;
    ground.updateMatrixWorld();

    /* Hero letters: they hop, lean away from the pointer, and fall past the camera when the page scrolls. */
    if (names.length) {
      const at0 = calm.matches ? scrollY / HH : now.u, show = at0 < 1.02, one = W / HH >= 1.5, Z = -1, deep = (12 - Z) / 12, vw = halfW * deep, vh2 = 3.215 * deep, edge = vw * (small ? 0.94 : 0.965), gapW = 0.42, [n1, n2] = names;
      const size = one ? (edge * 2) / (n1.width + n2.width + gapW) : small ? (edge * 2) / n1.width : Math.min((edge * 1.3) / n1.width, vh2 * 0.4), topY = vh2 - (inset / HH) * vh2 * 2 - (one ? 0.32 : 0.2), base = topY - size;
      names.forEach((q, n) => {
        q.g.visible = show; if (!show) return; q.g.scale.setScalar(size); const row = !one && n ? size * 1.16 : 0;
        q.g.position.set(one ? (n ? edge - (n2.width * size) / 2 : -edge + (n1.width * size) / 2) : n && !small ? edge - (n2.width * size) / 2 : -edge + (q.width * size) / 2, base - row, Z);
        q.list.forEach((l, i) => {
          const id = i + n * n1.list.length, r1 = ((id * 37) % 11) / 11 - 0.5, r2 = ((id * 53) % 13) / 13 - 0.5, go = calm.matches ? 0 : clamp(now.u * 1.15 - (id % 4) * 0.05), wx = q.g.position.x + l.x * size, wy = base - row + size * 0.4;
          const dx = mouse.x * 2 * vw - wx, dy = -mouse.y * 2 * vh2 - wy, nearBy = small || calm.matches || !(mouse.x || mouse.y) ? 0 : Math.exp(-(dx * dx + dy * dy) / 1.6); l.push = mix(l.push, nearBy, k); l.hop = Math.max(0, l.hop - dt * 1.5); const wave = born < 0 ? 0 : Math.sin(clamp((age - 0.5 - id * 0.06) / 0.5) * Math.PI);
          l.m.position.set(l.x + r1 * go * 1.6, (at0 * vh2 * (calm.matches ? 2 : 0.8)) / size - go * go * 0.8 + (Math.sin(l.hop * Math.PI) + wave) * 0.34, l.push * -0.9 + (go * go * (11 + (r2 + 0.5) * 9)) / size); l.m.visible = calm.matches || l.m.position.z * size < 11.6; l.m.rotation.set(go * (1.6 + r2 * 3) - l.push * clamp(dy, -1, 1) * 0.7, l.push * clamp(dx, -1, 1) * 0.9 + go * r1 * 3 + (1 - (1 - l.hop) ** 3) * (l.hop > 0 ? 6.283 : 0), go * r1 * 2.6);
        });
      });
    }

    /* Tower pose. */
    const i = Math.min(4, Math.floor(now.u)), f = ease(now.u - i), at = (n) => (n === 0 && names.length && !small ? [0.42 * halfW, W / HH >= 1.5 ? -0.95 : -1.3, (W / HH >= 1.5 ? 0.98 : 0.86) * fit] : n === 2 && route ? [0, -9, 1] : spot(POSES[n])), A = at(i), B = at(i + 1);
    v.set(A[0], A[1], 0); v2.set(B[0], B[1], 0);
    const hubAt = ground.localToWorld(new THREE.Vector3(HUB[0], HUB[1], 1.02));
    if (i === 3) v2.copy(hubAt); if (i === 4) v.copy(hubAt);
    v.lerp(v2, f); v.y += Math.sin(t * 1.3) * 0.07 * (1 - tilt) + Math.sin(towerKick * Math.PI) * 0.9;
    float.position.copy(v); float.position.z += Math.sin(f * Math.PI) * 1.4;
    quat.setFromEuler(eul.set(...POSES[i].r)); quat2.setFromEuler(eul.set(...POSES[i + 1].r)); float.quaternion.copy(quat.slerp(quat2, f));
    const idle = calm.matches ? 0 : Math.sin(t * 0.7) * 0.22 * Math.max(near(0), near(5));
    node.rotation.set(0, idle + lean.x * 0.5 + Math.sin(f * Math.PI) * (i % 2 ? -1 : 1) * 0.9 + (1 - Math.pow(1 - towerKick, 3)) * Math.PI * 2 + flash * 0.12 * Math.sin(t * 60), 0);
    float.scale.setScalar(Math.max(0.0001, mix(A[2], B[2], f) * regrow));

    /* The dive: each layer rushes past the camera, then the tower snaps shut again. */
    const raw = now.q[2] * 4, si = Math.floor(raw), step = si + ease((raw - si - 0.18) / 0.64);
    const open = ease((now.u - 1.25) / 0.75) * (1 - ease(raw - 3)) * (now.u > 2.02 && raw < 0.01 ? 0 : 1) * (now.u > 2 ? 1 - ease((now.u - 2) * 4) : 1);
    const hot = [0, 1, 2, 3, 4].map((n) => ease(1.2 - Math.abs(raw - n) * 1.5) * near(2) * (route ? 0 : now.u > 2 ? 1 - ease((now.u - 2) * 3) : 1));
    float.scale.multiplyScalar(1 - 0.24 * hot[4]);
    LAYERS.forEach((n, j) => {
      const p = parts[n], fall = born < 0 ? 1 : bounce((age - 0.15 - (3 - j) * 0.22) / 0.75);
      const d = Math.min(step, 3) - j;
      const breathe = calm.matches ? 0 : (1.5 - j) * 0.2 * (0.5 + 0.5 * Math.sin(t * 1.6)) * Math.max(near(0), near(5)) * ease((age - 1.8) / 1);
      p.position.y = mix(home[n] + breathe + Math.sin(towerKick * Math.PI) * (1.5 - j) * 0.6, d * (small ? 17 : GAP), open) + (1 - fall) * 8;
      p.rotation.y = d * 2.2 * open + (1 - fall) * (j % 2 ? 2 : -2);
      p.visible = !(open > 0.5 && Math.abs(d) > 1.6);
    });
    const b = layers.browser;
    ['side', 'card', 'stat', 'chart'].forEach((n, j) => { b.parts[n].position.z = 0.11 + hot[0] * (0.22 + 0.16 * j + Math.sin(t * 2.4 + j * 1.5) * 0.12); });
    b.bars.forEach((m, j) => { m.scale.y = calm.matches ? 1 : mix(1, 0.45 + 0.75 * (0.5 + 0.5 * Math.sin(t * 4 + j * 0.9)), Math.max(hot[0], 0.6)); });
    const talk = (0.5 + 0.5 * Math.sin(t * 5)) * 0.2 * hot[1];
    layers.api.parts.left.position.set(-talk, 0, hot[1] * 0.3); layers.api.parts.right.position.set(talk, 0, hot[1] * 0.3); layers.api.parts.dots.position.z = hot[1] * (0.3 + Math.abs(Math.sin(t * 5)) * 0.2);
    runners.forEach((m, j) => {
      const p = (t * 0.8 + j * 0.29) % 1, lane = -0.36 + (j % 4) * 0.24, a = mix(1.5, 0.55, ease(p)), s = j % 2 ? 1 : -1;
      m.visible = hot[1] > 0.05; m.scale.setScalar(hot[1] * 1.3);
      if (j < 8) m.position.set(a * s, lane, 0.13); else m.position.set(lane, mix(1.05, 0.55, p) * s, 0.13);
    });
    layers.server.parts.bladeA.position.z = hot[2] * (0.5 + 0.5 * Math.sin(t * 2.6)) * 1.1; layers.server.parts.bladeB.position.z = hot[2] * (0.5 - 0.5 * Math.sin(t * 2.6)) * 1.1;
    const db = layers.database.parts, spread = hot[3] * (0.42 + Math.sin(t * 2) * 0.1);
    db.top.position.y = spread; db.bottom.position.y = -spread; db.top.rotation.y = t * 1.2 * (hot[3] > 0 ? 1 : 0); db.middle.rotation.y = -t * 0.9 * (hot[3] > 0 ? 1 : 0); db.bottom.rotation.y = t * 0.7 * (hot[3] > 0 ? 1 : 0);
    records.visible = hot[3] > 0.02;
    if (records.visible) for (let j = 0; j < 54; j++) {
      const p = (t * 0.28 + j / 54) % 1, a = j * 2.4 + p * 5, rad = mix(2.5, 0.75, ease(p)), lv = (j % 3) - 1;
      mat.makeRotationFromEuler(eul.set(p * 6, a, j)).scale(v2.setScalar(Math.sin(p * Math.PI) * hot[3])).setPosition(Math.cos(a) * rad, mix(1.7, lv * 0.62 + 0.2, ease(p)), Math.sin(a) * rad);
      records.setMatrixAt(j, mat);
    }
    records.instanceMatrix.needsUpdate = true;
    float.updateMatrixWorld(true);

    /* Cable and sparks. */
    const cab = plug * (1 - ease((now.u - 1.15) * 2.5));
    cable.visible = cab > 0.01 && now.u > 0.4 && now.u < 1.6;
    const socket = parts.server.localToWorld(new THREE.Vector3(-1.12, 0.155, 1.02));
    if (cable.visible) {
      const nose = parts.server.localToWorld(new THREE.Vector3(-1.12, 0.155, mix(5, 1.0, cab))), start = new THREE.Vector3(-halfW - 1.4, small ? 0 : -0.75, 1), end = parts.server.localToWorld(new THREE.Vector3(-1.12, 0.155, 1.9)), pre = parts.server.localToWorld(new THREE.Vector3(-1.12, -0.1, 3.6));
      const whip = (1 - cab) * 1.2 * Math.sin(t * 5); end.lerp(start, 1 - cab); pre.lerp(start, 1 - cab); pre.y += whip; plugEnd.position.copy(end).lerp(nose, 0); parts.server.getWorldQuaternion(plugEnd.quaternion); plugEnd.scale.setScalar(float.scale.x); plugEnd.position.add(v2.set(0, 0, -0.93 * float.scale.x).applyQuaternion(plugEnd.quaternion));
      cable.geometry.dispose();
      cable.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(start, start.clone().add(new THREE.Vector3(2, whip - 0.5, 0)), pre, end), 56, 0.11 * float.scale.x, 10);
    }
    plugEnd.visible = cable.visible;
    const burst = clamp((now.q[1] - Q2 - 0.04) / (route ? 0.3 : 0.45));
    sparks.forEach((m) => {
      m.visible = burst > 0.001 && burst < 0.999 && near(1) > 0.5; if (!m.visible) return;
      m.position.copy(socket).addScaledVector(m.userData.dir, burst * 2.4); m.position.y -= burst * burst * 3.4; m.scale.setScalar((1 - burst) * 1.6);
    });

    /* About: lean in while the plug goes in, then dive into the power light. */
    if (route && !calm.matches && now.u > 0.9 && now.u < 1.5 && !touring) {
      const q = now.q[1], look = (small ? 0.42 : 0.62) * ease((q - 0.2) / 0.2) * (1 - ease((q - 0.52) / 0.14)), z = clamp((q - 0.84) / 0.155);
      if (look > 0) { v.copy(socket).add(v2.set(small ? 0.2 : 1.0, 0.6, 5.2)); camera.position.lerp(v, look); quat.copy(camera.quaternion); camera.lookAt(v.copy(socket).add(v2.set(small ? 0 : -1.5, small ? -0.5 : 0, 0))); camera.quaternion.slerpQuaternions(quat, camera.quaternion.clone(), look); }
      if (z > 0) { power.getWorldPosition(v2); v.set(0, 0, 1).applyQuaternion(parts.server.getWorldQuaternion(quat)); const from = camera.position.clone(), d = 11 * (0.03 / 11) ** z; v.multiplyScalar(d).add(v2); camera.position.lerp(v, ease(z * 1.8)); v.set(0, 0, 0).lerp(v2, ease(z * 2)); camera.lookAt(v); camera.near = 0.008; if (from.z < 0) camera.near = 0.1; }
    }

    /* The parcel rides along: on the tower, on every layer, onto the disc, and into the field. */
    drop = Math.min(1, drop + dt * 0.9);
    {
      const sc = float.scale.x, rest = near(2) * (1 - ease(raw - 3)), inDb = ease((raw - 2.45) / 0.5), fieldK = ease((now.u - 3.35) / 0.6) * (1 - ease((now.u - 4.1) / 0.7));
      const top = v2.set(0, parts.browser.position.y + 0.42, 0.1).applyMatrix4(node.matrixWorld).clone(); top.y += 0.3 * sc;
      const ride = float.localToWorld(new THREE.Vector3(small ? -0.7 : -1.45, 0.75, 1.2)), disc = float.localToWorld(new THREE.Vector3(0, 1.0 + spread, 0));
      ride.lerp(disc, inDb);
      parcel.position.copy(open > 0.02 || rest > 0.5 ? top.lerp(ride, ease(rest * 1.4 - 0.4)) : top);
      const tumble = (raw - si > 0 ? ease((raw - si - 0.18) / 0.64) : 0) * rest * (raw < 3 ? 1 : 0), intro = born < 0 ? 1 : bounce((age - 1.5) / 0.8);
      let size = mix(small ? 0.56 : 0.6, small ? 0.6 : 0.52, rest) * sc;
      if (fieldK > 0) { parcel.position.lerp(ground.localToWorld(v2.set(YOU[0], YOU[1], 0.55)), fieldK); size = mix(size, small ? 0.5 : 0.72, fieldK); }
      size = Math.max(0.0001, past ? size * regrow : size);
      parcel.position.y += (1 - intro) * 7 + (1 - bounce(drop)) * 5 + Math.sin(t * 1.8) * 0.06 * (1 - fieldK) + Math.sin(towerKick * Math.PI) * 0.5;
      parcel.rotation.set(tumble * Math.PI * 2 + 0.06, Math.sin(t * 0.9) * 0.22 * (1 - fieldK * 0.6) + lean.x * 0.4 + (1 - drop) * 7, tumble * 0.4 - 0.04);
      parcel.scale.setScalar(size);
      const you = fieldK * ease((now.u - 3.7) / 0.2);
      youLine.visible = you > 0.01; youLine.geometry.setDrawRange(0, Math.floor(you * 40) * 36); youDot.visible = you > 0.98; youCurve.getPoint((t * 0.7) % 1, youDot.position);
    }

    /* Clients join in the last step of the dive. */
    clients.forEach((c, n) => {
      const p = clamp(hot[4] * 1.3 - n * 0.25), on = p > 0.01; c.pivot.visible = c.line.visible = on; c.dots.forEach((d) => { d.visible = p > 0.9; });
      if (!on) return;
      const sc = float.scale.x, dx = small ? 1.6 : 2.4;
      c.pivot.position.set(float.position.x + c.side * dx * sc, float.position.y + (small ? -1.75 : 0.3 - n * 0.5) * sc + Math.sin(t * 2 + n * 2) * 0.12, 1.2);
      c.pivot.rotation.set(0.1, -c.side * 0.45 + Math.sin(t * 1.4 + n) * 0.2, c.side * 0.08); c.pivot.scale.setScalar(Math.max(0.001, back(p)) * c.s * sc);
      const from = parts.api.localToWorld(new THREE.Vector3(c.side * 1.5, 0.12, 0)), to = c.pivot.position.clone(); to.y += 0.4 * sc;
      const curve = new THREE.CubicBezierCurve3(from, from.clone().add(new THREE.Vector3(c.side * 0.3, 1.3 * sc, 0)), to.clone().add(new THREE.Vector3(0, 1.4 * sc, 0)), to);
      c.line.geometry.dispose(); c.line.geometry = new THREE.TubeGeometry(curve, 30, 0.028 * sc, 6);
      c.dots.forEach((d, j) => curve.getPoint((t * 0.7 + j / 3) % 1, d.position));
    });

    /* Projects: orbit, get swallowed, launch, land, orbit again. */
    const swallow = ease(now.u / 0.7), launch = clamp((now.u - 2.35) / 0.65), home2 = ease((now.u - 4.1) / 0.8);
    const turn = now.q[3] * (count - 1), ts = Math.floor(turn), held = calm.matches ? Math.round(turn) : ts + ease((turn - ts - 0.15) / 0.7), R = small ? 3.4 : 5.6;
    ground.getWorldQuaternion(quat2); quat2.multiply(upright);
    things.forEach((o, n) => {
      const m = o.pivot; o.kick = Math.max(0, o.kick - dt * 1.2);
      const oa = (n / count) * Math.PI * 2 + (calm.matches ? 0 : t * 0.22) + swallow * 3 * (now.u < 2 ? 1 : 0);
      const orbit = new THREE.Vector3(Math.cos(oa) * (small ? 1.2 : halfW * 0.62) + (small ? 0 : halfW * 0.28), (small ? (now.u < 2 ? -0.05 : 0.3) : -0.05) + Math.sin(oa) * (small ? 0.72 : 1.45) + Math.sin(t * 1.5 + n) * 0.1, Math.sin(oa) * -2.2);
      const orbitSize = small ? 0.23 : 0.4 * fit;
      let size, land = 0;
      if (now.u < 2) {
        const pop = born < 0 ? 1 : back((age - 1.0 - n * 0.07) / 0.6);
        v.copy(orbit).lerp(float.position, swallow); size = orbitSize * Math.max(0, pop) * (1 - swallow);
        quat.setFromEuler(eul.set(0.25, t * 0.5 + n + swallow * 8, 0));
      } else {
        const d = n - held, ang = (d / count) * Math.PI * 2, face = clamp(1 - Math.abs(d)), up = back((launch - (Math.abs(((n + count / 2) % count) - count / 2)) * 0.05) / 0.7);
        land = clamp((now.u - 3.12 - n * 0.028) / 0.5);
        v.set(Math.sin(ang) * R, (small ? 0.62 : heads[0] ? -0.2 : 0.15) + Math.sin(face * Math.PI) * 0.25, (Math.cos(ang) - 1) * R + 1.5); v.lerp(v2.copy(float.position), 1 - up);
        size = mix(small ? 0.42 : 0.62, small ? 0.72 : heads[0] ? 1.16 : 1.3, ease(face)) * (small ? 1 : fit) * Math.max(0, up) * ease((Math.cos(ang) + 0.3) * 2.5);
        quat.setFromEuler(eul.set(0.26 + lean.y * 0.4, 0.4 + d * 2.6 + Math.sin(t * 0.9) * 0.28 * face + lean.x * 0.8 * face, 0));
        if (land > 0) {                    // up into the air, then drop onto the field
          ground.localToWorld(v2.set(FIELD[n][0], FIELD[n][1], 0.5));
          const go = ease(land / 0.45), drop = bounce((land - 0.4) / 0.6);
          v.lerp(new THREE.Vector3(v2.x, 0, v2.z), go); v.y = land < 0.4 ? mix(v.y, 4.6, go) : mix(4.6, v2.y, drop);
          quat.slerp(quat2, ease(land / 0.7)); size = mix(size, 0.44 * ground.scale.x, go);
        }
        if (home2 > 0) { v.lerp(orbit, home2); size = mix(size, orbitSize, home2); quat.slerp(new THREE.Quaternion().setFromEuler(eul.set(0.25, t * 0.5 + n, 0)), home2); }
      }
      if (past) size *= regrow;
      m.visible = size > 0.004; if (!m.visible) return;
      o.animate(calm.matches ? 0.6 : t + n);
      m.position.copy(v); m.position.y += Math.sin(o.kick * Math.PI) * 1.1 + (near(4) > 0.95 && !calm.matches ? flight.hop(n, now.q[4]) : 0);
      m.quaternion.copy(quat); if (o.kick) m.rotateY((1 - (1 - o.kick) ** 3) * Math.PI * 2);
      const sq = clamp(speed * 0.05, -0.12, 0.12) * (1 - land); m.scale.set(size * (1 - sq), size * (1 + Math.abs(sq)), size * (1 - sq));
    });
    onTurn?.(held);
    const front = clamp(Math.round(goal.q[3] * (count - 1)), 0, count - 1);
    if (front !== shown) { shown = front; onProject?.(front); }

    /* Project titles: letters roll out over the top, the next ones roll in from below. */
    heads.forEach((h, n) => {
      if (!h) return; const d = n - held, on = now.u > 2.05 && now.u < 4 && Math.abs(d) < 0.98; if (!on) { if (h.w) h.w.g.visible = false; return; }
      const w = headOf(n), Z = small ? -2.5 : -4.2, deep = (12 - Z) / 12, size = Math.min((halfW * deep * 1.9) / w.width, small ? 1.3 : 2.75 * deep * 0.74), leave = ease((now.u - 3) / 0.45); w.g.visible = true; w.g.scale.setScalar(size); w.g.position.set(small ? 0 : -lean.x * 0.5, small ? (3.215 - (inset / HH) * 6.43 - 0.45) * deep - size : (0.42 + (2.0 - size / deep) * 0.5) * deep, Z);
      w.list.forEach((l, i) => { const j = i / w.list.length, a = d > 0 ? ease((0.5 - d) * 2.9 - j * 0.45) : 1 - ease(-d * 3.1 - j * 0.4), birth = n === 0 && now.u < 3 ? back((now.u - 2.5 - j * 0.12) / 0.3) : 1, q = a * birth * (1 - ease(leave * 1.4 - j * 0.4)); l.m.visible = q > 0.02; l.m.position.y = (d > 0 || birth < 1 || leave > 0 ? -1 : 1) * (1 - q) * 1.25; l.m.rotation.x = (d > 0 || leave > 0 ? 1 : -1) * (1 - q) * 1.9; l.m.scale.y = Math.max(0.02, clamp(q * 1.15)); });
    });

    /* Field: landing shocks, then connections shoot out of the tower. */
    const grow = back((now.u - 3.6) / 0.3) * (1 - home2); hub.visible = grow > 0.01; hub.scale.setScalar(Math.max(0.001, grow));
    const clear = near(4) > 0.95 ? (now.q[4] < 0.43 ? 1 - ease((now.q[4] - 0.19) / 0.05) : ease((now.q[4] - 0.45) / 0.05) * (1 - ease((now.q[4] - 0.67) / 0.06))) : 1;   // no wires in front of the wall and the container
    if (clear < 0.98) youDot.visible = youLine.visible = false;
    links.forEach((l, n) => {
      const land = (now.u - 3.12 - n * 0.028) / 0.5, s = clamp((land - 0.6) / 0.4), p = ease((now.u - 3.72 - n * 0.012) / 0.16) * (1 - ease((now.u - 4.02) * 5)) * clear;
      l.shock.visible = s > 0 && s < 1; l.shock.scale.setScalar(0.2 + s * 1.5); l.shock.material.opacity = 1 - s;
      l.line.visible = p > 0.01; l.line.geometry.setDrawRange(Math.floor(((1 - p) * l.total) / 30) * 30, Infinity);
      l.pulse.visible = p > 0.98; l.curve.getPoint((t * 0.5 + n * 0.17) % 1, l.pulse.position);
    });

    const fly = calm.matches ? [0.08, 0.4, 0.57, 0.8, 1][Math.min(4, Math.floor(now.q[4] * 5))] : now.q[4];
    const isIn = flight.update({ p: fly, alive: past || now.u > 4.3 ? 0 : clamp(now.u - 3), t, camera, calm: calm.matches });
    // The two jobs have their own scene. It is built during the flight, before anyone gets there.
    if (jobs && !work && now.u > 3.2) soon('work', () => { work ??= ready(createJobs({ env: env.texture, titles: jobTitles, label: face })); });
    const working = jobs && past && goal.job < 1 && now.u < 4.02;
    if (jobs) { const g = clamp(goal.job); jobP = calm.matches ? (g < 0.23 ? 0.215 : g < 0.5 ? 0.44 : g < 0.73 ? 0.735 : g < 0.94 ? 0.9 : 1) : Math.abs(g - jobP) > 0.4 ? g : mix(jobP, g, k); }
    if (working && !work) work = createJobs({ env: env.texture, titles: jobTitles, label: face });
    if ((isIn || working) !== inside) { inside = isIn || working; onInside?.(inside); }
    if (working) work.update({ p: jobP, t, w: W, h: HH, inset, calm: calm.matches, lean });
    // Outside the job: the long walk with the robot.
    if (crew && !club && goal.job > 0.05 && now.u > 3.9) soon('club', () => { club ??= ready(createCrew({ env: env.texture, label: face, ...crewOptions })); });
    const walking = crew && past && !working && goal.crew < 1 && now.u < 4.02;
    if (crew) { const g = clamp(goal.crew), st = [0.025, 0.15, 0.245, 0.32, 0.49, 0.585, 0.765, 0.87, 1]; crewP = calm.matches ? st[[0.055, 0.165, 0.25, 0.36, 0.505, 0.64, 0.785, 0.95, 2].findIndex((e) => g < e)] : Math.abs(g - crewP) > 0.4 ? g : mix(crewP, g, k); }
    if (walking && !club) club = createCrew({ env: env.texture, label: face, ...crewOptions });
    if (walking) club.update({ p: crewP, t, w: W, h: HH, inset, calm: calm.matches, lean });
    // The trip through the system, between the power light and the first project.
    if (route && !trip) { const make = () => (trip ??= ready(createRoute({ env: env.texture, label: face, ...routeOptions }))); if (touring) make(); else if (age > 2.4 || now.u > 0.4) soon('trip', make); }
    if (route) { const g = clamp(goal.trip), st = Math.min(4, Math.floor(g * 5)); tripP = calm.matches ? st * 0.2 + [0.105, 0.09, 0.076, 0.13, 0.15][st] : Math.abs(g - tripP) > 0.25 ? g : mix(tripP, g, k); }
    if (touring) trip.update({ p: tripP, t, w: W, h: HH, inset, calm: calm.matches, lean });
    // The room behind the red door.
    ending = finale && past && !working && !walking && goal.end >= 0;
    if (finale && !end) { const make = () => (end ??= ready(createFinale({ env: env.texture, label: face, projects }))); if (ending) make(); else if (goal.crew > 0.1 && now.u > 3.9) soon('end', make); }
    if (finale) { const g = clamp(goal.end); endP = calm.matches ? (g < 0.5 ? 0.46 : 1) : Math.abs(g - endP) > 0.4 ? g : mix(endP, g, k); }
    if (ending) end.update({ p: endP, t, dt, w: W, h: HH, inset, calm: calm.matches, lean });
    if (!working && !walking && !touring && !ending) frameCamera(camera, { w: W, h: HH, inset, amount: past ? 0 : ease((now.u - 3.4) * 2) * (1 - ease((now.q[4] - 0.8) / 0.05)) });

    if (seen) { const v3 = working ? work : walking ? club : touring ? trip : ending ? end : null; renderer.render(v3 ? v3.scene : scene, v3 ? v3.camera : camera); }
  };
  const onVis = () => { seen = !document.hidden; }; document.addEventListener('visibilitychange', onVis);
  frame = requestAnimationFrame(tick);

  return {
    scene, node, setVisitor,
    /** The visitor sends their name: the parcel drops onto the tower and the tower answers. */
    send(name) { setVisitor(name); if (!calm.matches) { drop = 0; names.flatMap((q) => q.list).forEach((l, i) => setTimeout(() => { l.hop = 1; }, 520 + i * 45)); setTimeout(() => { towerKick = 1; }, 480); } },
    dispose() {
      gone = true; cancelAnimationFrame(frame); sizer.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('click', onTap); document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); });
      labelMap.dispose(); flight.dispose(); work?.dispose(); club?.dispose(); trip?.dispose(); end?.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
