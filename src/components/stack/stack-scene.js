// "Ride the request": one 3D scene for the whole page.
// Scroll drives the journey. Time drives the small life inside each object.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMaterials, buildStack, buildPhone, buildNode, buildContainers } from './models.js';
import { buildProject } from './project-models.js';
import { createFlight } from './field-flight.js';
import { createJobs } from './jobs-scene.js';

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
  { x: 0.24, y: -0.3, r: [0.5, 0.68, 0], s: 1.05, m: [0.25, 0.5] },    // hero (phones: up, clear of the copy)
  { x: 0.52, y: -0.3, r: [0.38, -0.5, 0], s: 1.08, m: [0.3, 0.58] },  // about: power on, right of the giant words
  { x: 0.24, y: -0.1, r: [0.78, 0.5, 0], s: 1.45, m: [0.55, 0.52] },   // capabilities: the dive
  { x: 0, y: -3.7, r: [0.62, 0.6, 0], s: 1.0, m: [-4.7, 0.62] },      // work: launch pad
  { x: 0, y: 0, r: [0.12, 0.5, 0], s: 0.34, m: [0, 0.62] },            // experience: in the field
  { x: 0.5, y: -0.3, r: [0.5, 0.6, 0], s: 0.9, m: [0.9, 0.5] },        // contact: right of the copy; on phones above it
];
const LAYERS = ['browser', 'api', 'server', 'database'];
const GAP = 5.2;                      // distance between layers during the dive
const FIELD = [[-4.6, 0.6], [-3.2, 3.4], [-5.9, 5.6], [-1.6, 5.8], [-1.9, 1.1], [-0.3, 8.0], [3.1, 4.9], [5.6, 6.6], [6.3, 2.9], [3.7, 0.9], [8.6, 5.0]];
const HUB = [1.0, 2.7];

/**
 * canvas    fixed, full-screen, transparent <canvas>
 * sections  six elements in scroll order: hero, about, capabilities, work, experience, contact
 * projects  [{ slug, domain }], one 3D object each, see project-models.js. domain: 'web', 'iot' or 'app'
 * stats     four numbers for the flight in the experience section, such as ['11', '44', '3', '2']
 * tools     names for the wall of tools; missing names become plain tiles
 * jobs      the element of the two-jobs section. It must be pulled up by 100vh so that it starts when the flight ends
 * jobTitles painted on the container wall and on the factory
 * onInside  called with true from the moment the camera is inside the container until the jobs section ends
 * onProject called with the index of the project in front
 */
export function createStackScene({ canvas, sections, projects = [], stats = ['11', '44', '3', '2'], tools = [], jobs = null, jobTitles = ['Web Developer Intern', 'IT Support Specialist'], onProject, onInside }) {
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
  let inside = false, work = null, jobP = 0;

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

  /* Measuring. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 1, HH = 1, halfW = 1, small = false, fit = 1, geom = [], jobGeom = null;
  const measure = () => {
    W = canvas.clientWidth || 1; HH = canvas.clientHeight || 1; small = W < 760 || W / HH < 0.85;   // portrait tablets take the phone layout
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(W, HH, false);
    camera.aspect = W / HH; camera.updateProjectionMatrix();
    halfW = Math.tan(Math.PI / 12) * 12 * camera.aspect; fit = clamp(camera.aspect / 1.55, 0.62, 1);
    geom = sections.map((s) => { const b = s.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height }; });
    if (jobs) { const b = jobs.getBoundingClientRect(); jobGeom = { top: b.top + scrollY, h: b.height }; }
  };
  const sizer = new ResizeObserver(measure); sizer.observe(canvas); sizer.observe(document.body); measure();

  /* Pointer: the scene leans towards it, and a tap makes an object jump. */
  const mouse = new THREE.Vector2(), lean = new THREE.Vector2(), ray = new THREE.Raycaster(), tap = new THREE.Vector2();
  const onMove = (e) => mouse.set(e.clientX / W - 0.5, e.clientY / HH - 0.5);
  let towerKick = 0;
  const onTap = (e) => {
    if (calm.matches || e.target.closest?.('a,button,input,textarea')) return;
    ray.setFromCamera(tap.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / HH) * 2), camera);
    const hit = ray.intersectObjects([float, ...things.filter((o) => o.pivot.visible).map((o) => o.pivot)], true)[0];
    if (!hit) return;
    const o = things.find((x) => { let q = hit.object; while (q) { if (q === x.pivot) return true; q = q.parent; } return false; });
    if (o) o.kick = 1; else towerKick = 1;
  };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('click', onTap);

  // u runs 0 to 5 across the sections. q[i] runs 0 to 1 inside a tall section.
  const target = () => {
    const y = scrollY; let u = 0;
    for (let i = 1; i < geom.length; i++) u += clamp((y + HH - geom[i].top) / HH);
    return { u: calm.matches ? Math.round(u) : u, q: geom.map((g) => (g.h > HH + 4 ? clamp((y - g.top) / (g.h - HH)) : 0)), past: geom[4] ? y >= geom[4].top + geom[4].h - (jobs ? HH : 2) : false, job: jobGeom ? (y - jobGeom.top) / Math.max(1, jobGeom.h - HH) : 1 };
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
    const past = goal.past, regrow = past ? ease((now.u - 4.05) / 0.7) : 1;   // after the container everything grows back from nothing
    speed = mix(speed, dt ? (now.u - before) / dt : 0, 0.1);
    lean.lerp(mouse, k * 0.5);
    camera.position.set(lean.x * 1.1, -lean.y * 0.7, 12); camera.lookAt(0, 0, 0);
    towerKick = Math.max(0, towerKick - dt * 1.1);

    /* Power: the tower is dark until the cable is in. */
    const plug = 0.55 * ease((now.u - 0.45) / 0.5) + 0.45 * ease(now.q[1] / 0.35);
    const off = now.u > 1.5 ? 0 : ease((now.u - 0.35) * 2.5) * (1 - ease((now.q[1] - 0.36) / 0.08));
    const flash = Math.exp(-(((now.q[1] - 0.44) / 0.07) ** 2)) * near(1);
    scene.environmentIntensity = mix(0.62, 0.05, off) + flash * 1.2; key.intensity = mix(2.6, 0.12, off) + flash * 3; rim.intensity = mix(1.6, 0.9, off);
    M.led.emissiveIntensity = (1.6 + (calm.matches ? 0 : Math.sin(t * 7) * 0.9)) * (1 - off) + flash * 5;

    /* Ground. */
    const tilt = ease(now.u - 3) * (1 - ease(now.u - 4));
    ground.visible = tilt > 0.01 && !past; ground.rotation.x = -1.32 * tilt;
    ground.position.set(0, mix(1, small ? -2.4 : -2.9, tilt), -3); ground.scale.setScalar(small ? 0.62 : 1); gridMat.opacity = tilt;
    ground.updateMatrixWorld();

    /* Tower pose. */
    const i = Math.min(4, Math.floor(now.u)), f = ease(now.u - i), A = spot(POSES[i]), B = spot(POSES[i + 1]);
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
    const hot = [0, 1, 2, 3, 4].map((n) => ease(1.2 - Math.abs(raw - n) * 1.5) * near(2) * (now.u > 2 ? 1 - ease((now.u - 2) * 3) : 1));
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
      const start = new THREE.Vector3(-halfW - 1.4, small ? 0 : -0.75, 1), end = socket.clone(), pre = parts.server.localToWorld(new THREE.Vector3(-1.12, -0.1, 3));
      const whip = (1 - cab) * 1.2 * Math.sin(t * 5); end.lerp(start, 1 - cab); pre.lerp(start, 1 - cab); pre.y += whip;
      cable.geometry.dispose();
      cable.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(start, start.clone().add(new THREE.Vector3(2, whip - 0.5, 0)), pre, end), 56, 0.11 * float.scale.x, 10);
    }
    const burst = clamp((now.q[1] - 0.4) / 0.45);
    sparks.forEach((m) => {
      m.visible = burst > 0.001 && burst < 0.999 && near(1) > 0.5; if (!m.visible) return;
      m.position.copy(socket).addScaledVector(m.userData.dir, burst * 2.4); m.position.y -= burst * burst * 3.4; m.scale.setScalar((1 - burst) * 1.6);
    });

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
    const turn = now.q[3] * (count - 1), ts = Math.floor(turn), held = ts + ease((turn - ts - 0.15) / 0.7), R = small ? 3.4 : 5.6;
    ground.getWorldQuaternion(quat2); quat2.multiply(upright);
    things.forEach((o, n) => {
      const m = o.pivot; o.kick = Math.max(0, o.kick - dt * 1.2);
      const oa = (n / count) * Math.PI * 2 + (calm.matches ? 0 : t * 0.22) + swallow * 3 * (now.u < 2 ? 1 : 0);
      // In contact the orbit tightens and moves right with the tower, off the copy.
      const cx = mix(0.34, 0.52, near(5)), cr = mix(0.62, 0.4, near(5));
      const orbit = new THREE.Vector3(Math.cos(oa) * (small ? 1.2 : halfW * cr) + (small ? 0 : halfW * cx), (small ? 0.35 : -0.05) + Math.sin(oa) * (small ? 0.72 : 1.45) + Math.sin(t * 1.5 + n) * 0.1, Math.sin(oa) * -2.2);
      const orbitSize = small ? 0.23 : 0.4 * fit;
      let size, land = 0;
      if (now.u < 2) {
        const pop = born < 0 ? 1 : back((age - 1.0 - n * 0.07) / 0.6);
        v.copy(orbit).lerp(float.position, swallow); size = orbitSize * Math.max(0, pop) * (1 - swallow);
        quat.setFromEuler(eul.set(0.25, t * 0.5 + n + swallow * 8, 0));
      } else {
        const d = n - held, ang = (d / count) * Math.PI * 2, face = clamp(1 - Math.abs(d)), up = back((launch - (Math.abs(((n + count / 2) % count) - count / 2)) * 0.05) / 0.7);
        land = clamp((now.u - 3.12 - n * 0.028) / 0.5);
        v.set(Math.sin(ang) * R, (small ? 0.62 : 0.15) + Math.sin(face * Math.PI) * 0.25, (Math.cos(ang) - 1) * R + 1.5); v.lerp(v2.copy(float.position), 1 - up);
        size = mix(small ? 0.42 : 0.62, small ? 0.72 : 1.3, ease(face)) * (small ? 1 : fit) * Math.max(0, up) * ease((Math.cos(ang) + 0.3) * 2.5);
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
    const front = clamp(Math.round(goal.q[3] * (count - 1)), 0, count - 1);
    if (front !== shown) { shown = front; onProject?.(front); }

    /* Field: landing shocks, then connections shoot out of the tower. */
    const grow = back((now.u - 3.6) / 0.3) * (1 - home2); hub.visible = grow > 0.01; hub.scale.setScalar(Math.max(0.001, grow));
    const clear = near(4) > 0.95 ? 1 - ease((now.q[4] - 0.67) / 0.06) : 1;   // no wires in front of the container
    links.forEach((l, n) => {
      const land = (now.u - 3.12 - n * 0.028) / 0.5, s = clamp((land - 0.6) / 0.4), p = ease((now.u - 3.72 - n * 0.012) / 0.16) * (1 - ease((now.u - 4.02) * 5)) * clear;
      l.shock.visible = s > 0 && s < 1; l.shock.scale.setScalar(0.2 + s * 1.5); l.shock.material.opacity = 1 - s;
      l.line.visible = p > 0.01; l.line.geometry.setDrawRange(Math.floor(((1 - p) * l.total) / 30) * 30, Infinity);
      l.pulse.visible = p > 0.98; l.curve.getPoint((t * 0.5 + n * 0.17) % 1, l.pulse.position);
    });

    const fly = calm.matches ? [0.08, 0.4, 0.57, 0.8, 1][Math.min(4, Math.floor(now.q[4] * 5))] : now.q[4];
    const isIn = flight.update({ p: fly, alive: past || now.u > 4.3 ? 0 : clamp(now.u - 3), t, camera, calm: calm.matches });
    // The two jobs have their own scene. It is built during the flight, before anyone gets there.
    if (jobs && !work && now.u > 3.9 && now.q[4] > 0.2) work = createJobs({ env: env.texture, titles: jobTitles, label: null });
    const working = jobs && past && goal.job < 1 && now.u < 4.02;
    if (jobs) { const g = clamp(goal.job); jobP = calm.matches ? (g < 0.23 ? 0.215 : g < 0.5 ? 0.44 : g < 0.73 ? 0.72 : g < 0.94 ? 0.86 : 1) : Math.abs(g - jobP) > 0.4 ? g : mix(jobP, g, k); }
    if (working && !work) work = createJobs({ env: env.texture, titles: jobTitles, label: null });
    if ((isIn || working) !== inside) { inside = isIn || working; onInside?.(inside); }
    if (working) work.update({ p: jobP, t, aspect: camera.aspect, calm: calm.matches, lean });

    if (seen) renderer.render(working ? work.scene : scene, working ? work.camera : camera);
  };
  const onVis = () => { seen = !document.hidden; }; document.addEventListener('visibilitychange', onVis);
  frame = requestAnimationFrame(tick);

  return {
    scene, node,
    dispose() {
      cancelAnimationFrame(frame); sizer.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('click', onTap); document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); });
      flight.dispose(); work?.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
