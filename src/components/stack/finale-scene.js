// The room behind the red door. The parcel opens, the whole system unpacks itself, and everyone from the page comes to say hello.
//   0.00-0.10 the parcel lands   0.10-0.32 it opens and unpacks   0.32-0.52 "Delivered."   0.52-0.70 the letters turn: "Your move."
import * as THREE from 'three';
import { word } from './letters.js';
import { C, jobMaterials, buildBadge } from './job-models.js';
import { buildStack } from './models.js';
import { buildProject } from './project-models.js';
import { buildRobot, buildFigure, buildFlag } from './crew-models.js';
import { frameCamera } from './framing.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, pop = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };

export function createFinale({ env, label, projects = [], words = ['Delivered.', 'Your move.'] }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 140), M = jobMaterials(); scene.background = new THREE.Color(C.red); scene.environment = env; scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight('#fff4e4', 2.5); key.position.set(-5, 9, 8); scene.add(key);
  const basic = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }), dark = basic('#b8290b'), stage = new THREE.Group(); scene.add(stage);
  const spot = (x, z, w, d, parent = stage) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), dark); m.scale.set(w, 1, d); m.position.set(x, 0.01 + Math.abs((x * 7) % 1) * 0.004, z); parent.add(m); return m; };
  const titles = words.map((t, i) => { const w = word(t, i ? M.shell : M.soft, { depth: 0.26 }); w.list.forEach((l) => l.m.geometry.translate(0, -0.35, 0)); scene.add(w.g); return w; });

  // The parcel is a real box: four walls and a lid that fall open.
  const box = new THREE.Group(); stage.add(box); const side = [M.red, M.red, M.red, M.red, label, label], W = 3.4, TALL = 1.46, wall = (w, h, m) => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), m); p.position.y = h / 2; g.add(p); box.add(g); return g; };
  const front = wall(W, TALL, side), rear = wall(W, TALL, side), left = wall(W, TALL, M.black), right = wall(W, TALL, M.black), lid = new THREE.Group(); front.position.z = W / 2; rear.position.z = -W / 2; left.position.x = -W / 2; right.position.x = W / 2;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.1, W + 0.1), M.red), tape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, W + 0.14), M.soft); lidMesh.position.z = tape.position.z = W / 2; lid.add(lidMesh, tape); lid.position.set(0, TALL, -W / 2); box.add(lid);

  const { node: tower, parts, home } = buildStack(M), towerAt = new THREE.Group(); towerAt.add(tower); stage.add(towerAt); const tag = new THREE.Mesh(new THREE.BoxGeometry(2.33, 1, 0.42), side); stage.add(tag);
  const crowd = projects.slice(0, 11).map((p, i, all) => {
    const made = buildProject(p.slug, M), b = new THREE.Box3().setFromObject(made.node), c = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), g = new THREE.Group(), n = all.length; made.node.position.sub(V(c.x, b.min.y, c.z)); g.add(made.node); stage.add(g);
    const outer = i % 2, a = mix(-1.42, 1.42, i / Math.max(1, n - 1)), R = outer ? 6.1 : 4.3; return { ...made, g, k: 1.75 / Math.max(z.x, z.y, z.z), to: V(Math.sin(a) * R * 1.12, 0, Math.cos(a) * R * 0.62 + 0.2 - (outer ? 0 : 0.2)), ry: -a * 0.5, kick: 0, sh: spot(Math.sin(a) * R * 1.12, Math.cos(a) * R * 0.62 + 0.2, 0.95, 0.5) };
  });
  const base = spot(0, 0, 3.1, 1.6), robot = buildRobot(M), badge = buildBadge(M), flag = buildFlag(M); stage.add(robot.node, badge.node, flag.node); const robotShade = spot(0, 0, 1.5, 0.9);
  const people = [M.gold, M.pcb, M.shell].map((m, i) => { const f = buildFigure(M, m); f.node.scale.setScalar(1.25); stage.add(f.node); return { n: f.node, x: [-3.0, 2.9, 3.7][i], z: [-1.4, -1.7, -1.1][i] }; });
  const paper = Array.from({ length: 80 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), new THREE.MeshStandardMaterial({ color: [C.cream, C.gold, C.green, C.ink][i % 4], side: THREE.DoubleSide, roughness: 0.8 })); stage.add(m); return m; });
  const eye = V(0, 0, 0), aim = V(0, 0, 0), a = V(0, 0, 0);

  return {
    scene, camera, picks: () => [...crowd.map((c) => c.g), towerAt], kick(o) { const c = crowd.find((q) => q.g === o); if (c) c.kick = 1; else this.jump = 1; }, jump: 0,
    update({ p, t, dt = 0.016, w, h, inset, calm, lean }) {
      const tall = w < h, T = calm ? 0.8 : t, open = clamp((p - 0.12) / 0.07), land = clamp(p / 0.09), burst = clamp((p - 0.17) / 0.13); this.jump = Math.max(0, this.jump - dt * 1.1);
      const settle = ease((p - 0.3) / 0.2); stage.position.set(tall ? 0 : mix(3.6, 4.9, settle), 0, 0); stage.scale.setScalar(tall ? 0.56 : mix(1, 0.9, settle)); stage.rotation.y = lean.x * 0.12 + (1 - ease(p / 0.3)) * -0.35;
      const drop = land < 0.62 ? (land / 0.62) ** 2 : 1 - Math.sin(((land - 0.62) / 0.38) * Math.PI) * 0.09; box.position.y = (1 - drop) * 11; box.rotation.set((1 - drop) * 0.7, (1 - drop) * 2.4, 0); const hit = Math.sin(clamp((land - 0.6) / 0.25) * Math.PI) * 0.14; box.scale.set(1 + hit, 1 - hit, 1 + hit); base.scale.set(3.1 * drop, 1, 1.6 * drop);
      const f = (k) => { k = clamp(k); return k < 0.7 ? (k / 0.7) ** 2 * 1.5708 : 1.5708 - Math.sin(((k - 0.7) / 0.3) * Math.PI) * 0.12; }; front.rotation.set(f(open * 1.2 - 0.1), 0, 0); rear.rotation.set(-f(open * 1.2 - 0.12), 0, 0); rear.children[0].rotation.y = 0; left.rotation.set(0, Math.PI / 2, 0); left.rotation.order = 'YXZ'; left.rotation.x = -f(open * 1.2 - 0.16); right.rotation.order = 'YXZ'; right.rotation.set(f(open * 1.2 - 0.2), Math.PI / 2, 0); const off = clamp((p - 0.115) / 0.07); lid.rotation.x = -off * 2.4; lid.position.y = TALL + off * off * 13; lid.position.z = -W / 2 - off * 2; lid.visible = off < 1;
      const up = pop((p - 0.15) / 0.11), hop = Math.sin(this.jump * Math.PI); towerAt.visible = p > 0.12; towerAt.scale.setScalar(Math.max(0.001, clamp(up, 0, 1.2)) * 1.32); towerAt.position.y = 1.35 + hop * 0.9; towerAt.rotation.set(0.0, 0.55 + Math.sin(T * 0.6) * 0.16 + (1 - (1 - this.jump) ** 3) * 6.283, 0); const gap = Math.sin(clamp((p - 0.17) / 0.1) * Math.PI) * 0.75 + hop * 0.35 + (calm ? 0 : Math.sin(t * 1.5) * 0.03 + 0.03); Object.keys(parts).forEach((n, j) => { parts[n].position.y = home[n] + (1.5 - j) * gap; });
      tag.visible = p > 0.17; const tg = pop((p - 0.2) / 0.08); tag.scale.setScalar(Math.max(0.001, tg)); tag.position.set(0, 3.75 + (1.5 * gap) * 1.32 + hop * 1.2 + Math.sin(T * 1.8) * 0.06, 0); tag.rotation.set(0.04, 0.15 + Math.sin(T * 0.8) * 0.2, -0.04);
      crowd.forEach((c, i) => { const q = clamp((burst - i * 0.045) / 0.5), e = ease(q); c.kick = Math.max(0, c.kick - dt * 1.2); c.g.visible = q > 0; c.sh.visible = q > 0.4; c.g.position.lerpVectors(a.set(0, 1.6, 0), c.to, e); c.g.position.y = mix(1.6, 0, e) + Math.sin(q * Math.PI) * 4.2 + Math.sin(c.kick * Math.PI) * 1.2 + (calm ? 0 : Math.max(0, Math.sin(t * 2.6 - i * 0.9)) ** 6 * 0.22 * e); c.g.rotation.set((1 - e) * 5, c.ry + (1 - e) * 4 + (1 - (1 - c.kick) ** 3) * 6.283, 0); const b = 1 + Math.sin(clamp((q - 0.86) / 0.14) * Math.PI) * 0.12; c.g.scale.set(c.k * b * mix(0.3, 1, e), (c.k / b) * mix(0.3, 1, e), c.k * b * mix(0.3, 1, e)); c.animate(T + i); });
      paper.forEach((m, i) => { const k = clamp((p - 0.165 - rnd(i) * 0.05) / 0.2), an = rnd(i + 30) * 6.283, r = (1.5 + rnd(i + 60) * 7) * Math.sqrt(k); m.visible = k > 0 && k < 1; m.position.set(Math.cos(an) * r, 1.6 + Math.sin(k * Math.PI * 0.62) * (5 + rnd(i + 90) * 4) - k * k * 4.6, Math.sin(an) * r * 0.6); m.rotation.set(k * 12 + i, k * 9 + i * 2, i + (calm ? 0 : t * 2)); });
      const enter = ease((p - 0.26) / 0.2), rx = mix(tall ? -9 : -14, -6.9, enter); robot.walk(rx + 14, () => 0, [-14, 3.3], calm ? 0 : Math.sin(t * 2.4) * 0.03); robot.node.visible = p > 0.24 && !tall; robot.head.rotation.set(0, lean.x * -1.3 - 0.25, lean.y * -0.5 + Math.sin(T * 1.6) * 0.06); robot.lidar.rotation.y = T * 5; robotShade.visible = robot.node.visible; robotShade.position.set(rx, 0.02, 3.3);
      people.forEach((o, i) => { const q = pop((p - 0.36 - i * 0.02) / 0.05); o.n.visible = p > 0.36; o.n.position.set(o.x, calm ? 0 : Math.abs(Math.sin(t * 3.4 + i)) * 0.28, o.z); o.n.scale.setScalar(Math.max(0.001, q) * 1.25); });
      badge.node.position.set(1.62, 3.95 + 1.5 * gap * 1.32, 0.35); const bk = pop((p - 0.3) / 0.05); badge.node.visible = p > 0.3; badge.node.scale.setScalar(Math.max(0.001, bk) * 1.4); badge.node.rotation.y = (1 - bk) * 5 + Math.sin(T * 1.5) * 0.3; flag.node.position.set(4.6, 0, -2.2); const fk = clamp((p - 0.38) / 0.08); flag.node.visible = fk > 0; flag.node.scale.setScalar(1.25 * Math.max(0.001, pop(fk * 2))); flag.raise(fk, T);
      // The title turns over, letter by letter.
      titles.forEach((q, n) => q.list.forEach((l, i) => { const wide = clamp(Math.max(w / h, 1.75) / 2.07, 0.8, 1), s = (tall ? 6.3 : (n ? 14.5 : 21.5) * wide) / titles[1].width, k = ease((p - 0.52 - i * 0.009) / 0.05), up = pop((p - 0.21 - i * 0.008) / 0.05), show = n ? k : 1 - k, x = q.list[i].x; q.g.scale.setScalar(s); q.g.position.set(tall ? 0 : (n ? 5.9 : 2.3) * wide * wide, (tall ? 7.4 : 5.0) + 0.35 * s, tall ? -3.5 : -6.4); l.m.visible = show > 0.5 && (n || p > 0.21); l.m.position.set(x, n ? 0 : (up - 1) * 1.6, 0); l.m.rotation.x = (n ? 1 - k : -k) * Math.PI + (calm || !n ? 0 : Math.sin(t * 1.4 + i * 0.5) * 0.05); l.m.scale.y = 1; }));
      const keys = [[0, [0, 7.5, 21], [2.4, 2.4, 0]], [0.1, [1.6, 4.4, 14.5], [3.4, 2.0, 0]], [0.18, [2.6, 3.4, 13], [3.5, 2.5, 0]], [0.34, [0.2, 5.8, 19.5], [0.4, 3.25, 0]], [1, [0.4, 5.2, 19.5], [0.4, 3.25, 0]]]; let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const e = ease((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); eye.fromArray(keys[i][1]).lerp(a.fromArray(keys[i + 1][1]), e); aim.fromArray(keys[i][2]).lerp(a.fromArray(keys[i + 1][2]), e);
      if (tall) { eye.x = eye.x * 0.2; aim.x = 0; eye.sub(aim).multiplyScalar(1.28).add(aim); aim.y += mix(0, 1.4, ease((p - 0.18) / 0.14)); eye.y += 1; } else eye.sub(aim).multiplyScalar(clamp(1.75 / (w / h), 1, 1.5)).add(aim);
      if (!calm) eye.y += Math.sin(p * 4000) * 0.12 * Math.sin(clamp((land - 0.6) / 0.3) * Math.PI); camera.position.copy(eye); camera.position.x += lean.x * 1.3; camera.position.y -= lean.y * 0.7; camera.lookAt(aim);
      frameCamera(camera, { w, h, inset, lift: tall ? mix(0.04, 0.235, settle) : 0, amount: ease(p / 0.05) });
    },
    dispose() { scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m && m !== label) m.dispose(); }); }); },
  };
}
