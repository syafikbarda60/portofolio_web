// "Outside the job": one long tracking shot. A rescue robot carries the visitor's parcel past three places.
// The robot's distance comes from the scroll, so every step it takes is the visitor's.
//   0.00-0.06 out of the gold   0.06-0.33 HIMASKOM   0.40-0.60 CERC   0.67-0.90 URDC   0.92-1 into the red door
import * as THREE from 'three';
import { digitGeometries } from './digits.js';
import { C, jobMaterials, buildBadge, sign } from './job-models.js';
import { buildRobot, buildFigure, buildOrg, buildFlag, buildSystemCube, buildMagnifier, buildBranches, buildRubble, buildScope, buildDoor, rubbleHeight, strut } from './crew-models.js';
import { frameCamera } from './framing.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, pop = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TRACK = 2.4, START = -13, RUBBLE = 42;            // z of the robot's path, x where it starts, x where the rubble starts
const WALK = [[0, -13], [0.07, -4.5], [0.33, 5.5], [0.42, 19.5], [0.6, 27.5], [0.675, 40.6], [0.8, 54], [0.895, 58.4], [1, 58.4]];
//            progress, eye, aim
const SHOTS = [
  [0.00, [-7, 10, 24], [0, 2.4, 0]], [0.075, [-4.5, 3.6, 17], [0.4, 3.3, -2]], [0.14, [6.2, 3.4, 13.2], [2.8, 3.5, -3]], [0.205, [-3.4, 6.6, 17], [1.0, 3.1, -3]], [0.29, [7.4, 1.7, 17.4], [1.6, 4.9, -3]],
  [0.365, [10.4, 1.9, 9.6], [12.4, 1.35, 1.6]], [0.44, [19.6, 3.4, 14.6], [23.6, 3.4, -2]], [0.495, [27.6, 4.6, 11.6], [24, 3.3, -2]], [0.565, [29.8, 5.2, 15.4], [30.4, 2.0, -1]],
  [0.635, [32.4, 1.6, 9.2], [34.6, 1.3, 1.8]], [0.71, [41.8, 3.2, 13.6], [46.4, 2.2, 1.2]], [0.775, [53.4, 3.8, 12.4], [51.4, 2.3, 0.8]], [0.85, [54.6, 3.4, 15.6], [56.4, 2.9, -1.6]], [0.905, [61.6, 2.9, 13.4], [61.2, 2.5, 0]], [1, [61.6, 2.9, 13.4], [61.2, 2.5, 0]],
];
const along = (keys, p) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const k = clamp((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); return [i, k]; };

export function createCrew({ env, label, newUnit = ['Monitoring', '& Upgrading'], years = ['2025', '2025', '2023'] }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 140), M = jobMaterials(), gold = new THREE.Color(C.gold); scene.environment = env; scene.environmentIntensity = 0.62; scene.background = gold;
  const key = new THREE.DirectionalLight('#fff4e2', 2.5); key.position.set(-5, 9, 8); scene.add(key);
  const add = (o, x, y, z, s = 1) => { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g; };
  // Flat shadows and a dashed track: the world is one colour, so these give it a floor.
  const shade = new THREE.MeshBasicMaterial({ color: '#dc9925', toneMapped: false }), spot = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), shade); m.scale.set(w, 1, d); m.position.set(x, 0.01 + Math.abs(x % 1) * 0.004, z); scene.add(m); return m; };
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.012, 0.1), new THREE.MeshBasicMaterial({ color: C.ink, toneMapped: false }), 60), mat = new THREE.Matrix4(); for (let i = 0; i < 60; i++) { const x = -16 + i * 1.5; dash.setMatrixAt(i, mat.makeTranslation(x, x > RUBBLE - 1 && x < RUBBLE + 12.4 ? -1 : 0.02, TRACK + 1.9)); } scene.add(dash);
  const digits = years.map((y, j) => { const { geos, xs } = digitGeometries(y, 0.24), g = new THREE.Group(), m = [M.black, M.red, M.pcb][j]; const list = geos.map((geo, i) => { const d = new THREE.Mesh(geo, m); d.position.x = xs[i]; g.add(d); return d; }); g.scale.setScalar(j ? 4.4 : 5.2); g.position.set([2.6, 24.5, 47.5][j], 0, -10.5); scene.add(g); return { list, from: [0.036, 0.385, 0.645][j] }; });

  const robot = buildRobot(M), shadow = spot(0, TRACK, 1.7, 1.2); scene.add(robot.node);
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.33, 1, 0.42), [M.red, M.red, M.red, M.red, label, label]); scene.add(parcel);
  // HIMASKOM
  const org = buildOrg(M), orgAt = add(org.node, 1, 0, -3.4), flag = buildFlag(M); org.node.add(flag.node); const tag = sign(newUnit, { w: 760, h: 440, align: 'center', max: 0.62, pad: 0.07 }), tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.04), new THREE.MeshStandardMaterial({ map: tag.map, transparent: true, roughness: 0.6 })); tagMesh.position.z = 0.57; org.parts.units[3].add(tagMesh); document.fonts?.load('800 100px Archivo').then(() => tag.redraw(), () => {});
  const heads = org.parts.units.map((_, i) => { const f = buildFigure(M, [M.red, M.black, M.pcb, M.black, M.red][i]); org.node.add(f.node); return f.node; });
  const level = [3.0, 3.75, 3.3, 4.15, 3.55], scan = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 5.4), new THREE.MeshBasicMaterial({ color: C.red, toneMapped: false })); scan.position.set(0, 2.7, 0.8); org.node.add(scan);
  const spots = [-5, -2.5, 0, 2.5, 5].map((x) => spot(x + 1, -3.3, 1.0, 0.75));
  // CERC
  const cube = buildSystemCube(M), cubeAt = add(cube.node, 23.6, 3.6, -3), lens = buildMagnifier(M), lensAt = add(lens.node, 24, 3.6, 0.4), plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.5, 56), M.black); plinth.position.set(23.6, 0.25, -3); scene.add(plinth); spot(23.6, -3, 2.4, 1.8);
  const branches = buildBranches(M), branchAt = add(branches.node, 26.6, 0, -1.6), merged = buildBadge(M); merged.node.scale.setScalar(2.4); branches.node.add(merged.node); merged.node.position.set(8.8, 2.4, 0.3); spot(33, -1.6, 6.6, 0.35);
  // URDC
  const rubble = buildRubble(M); add(rubble.node, RUBBLE, 0, TRACK); spot(RUBBLE + 5.8, TRACK, 7.2, 2.6); const lost = buildFigure(M, M.gold), lostAt = add(lost.node, 50.6, 0.0, 0.0, 1.15), foundBadge = buildBadge(M), foundAt = add(foundBadge.node, 50.6, 2.1, 0, 1.7); spot(50.6, 0, 0.6, 0.4);
  const ringG = new THREE.TorusGeometry(1, 0.022, 8, 80).rotateX(Math.PI / 2), rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: C.red, transparent: true, toneMapped: false })); scene.add(m); return m; });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.4, 40, 1, true).translate(0, -2.2, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6df', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); scene.add(beam);
  const scope = buildScope(M), scopeAt = add(scope.node, 57.2, 3.3, -3.6), lead = new THREE.Mesh(new THREE.BufferGeometry(), M.red); lead.frustumCulled = false; scene.add(lead); spot(57.2, -3.6, 3, 0.9);
  const door = buildDoor(M), doorAt = add(door.node, 64, 0, -0.6); spot(64, 0.3, 2.6, 1.6);

  const eye = V(0, 0, 0), aim = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), top = V(0, 5.6, 0), rows = [[], [], []]; let lag = 0;
  const ground = (x) => rubbleHeight(x - RUBBLE);
  const step = (dist, off) => { const u = dist / 1.5 + off, g = u - Math.floor(u); return g < 0.5 ? 0 : Math.sin((g - 0.5) * 2 * Math.PI); };

  return {
    scene, camera,
    update({ p, t, w, h, inset, calm, lean }) {
      const tall = w < h, T = calm ? 0 : t;
      // Robot
      const [wi, wk] = along(WALK, p), x = mix(WALK[wi][1], WALK[wi + 1][1], wk), dist = x - START; robot.walk(dist, ground, [START, TRACK], calm ? 0 : Math.sin(t * 2.2) * 0.02);
      robot.head.rotation.set(0, Math.sin(T * 0.9) * 0.28 + (p > 0.08 && p < 0.33 ? 0.75 : p > 0.42 && p < 0.6 ? 0.7 : 0), Math.sin(T * 1.3) * 0.06); robot.lidar.rotation.y = T * 5; shadow.position.x = x; shadow.position.y = 0.02 + ground(x);
      // The parcel rides on its back and is dropped at the door.
      const give = ease((p - 0.895) / 0.035); a.set(-0.25, 0.78, 0).applyMatrix4(robot.frame.matrix); b.set(62.2, 0.62, 1.0); parcel.position.lerpVectors(a, b, give); parcel.position.y += Math.sin(give * Math.PI) * 1.6; parcel.rotation.set(0, 0.12 + give * 6.05, robot.frame.rotation.z * (1 - give)); parcel.scale.setScalar(0.62);
      digits.forEach((d) => d.list.forEach((m, i) => { const k = (p - d.from - i * 0.009) / 0.05; m.visible = k > 0; m.position.y = (pop(k) - 1) * 1.15; }));

      // HIMASKOM: a new unit joins, every unit is measured, the heads go up.
      const here = p < 0.42 && p > 0.04; spots.forEach((m, i) => { const k = clamp((p - (i === 3 ? 0.15 : 0.04)) / 0.03); m.visible = k > 0 && p < 0.42; m.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k * 0.75)); }); orgAt.visible = here; if (here) {
        const rise = pop((p - 0.04) / 0.045), join = ease((p - 0.1) / 0.045), snap = clamp((p - 0.145) / 0.02), sweep = clamp((p - 0.175) / 0.065), up = pop((p - 0.265) / 0.04); org.node.scale.set(1, Math.max(0.001, rise), 1);
        org.parts.lead.position.y = 6.35 + Math.sin(snap * Math.PI) * 0.22 + ease(sweep) * 0.75; top.y = org.parts.lead.position.y - 0.6; scan.visible = sweep > 0 && sweep < 1; scan.position.x = mix(-6.6, 6.6, sweep);
        org.parts.units.forEach((u, i) => {
          const ux = -5 + i * 2.5, m = ease((sweep * 13.2 - 6.6 - ux) / 1.3 + 0.2), y = mix(2.5, level[i] + 0.35, m), isNew = i === 3, j = isNew ? join : 1;
          u.position.set(ux + (isNew ? (1 - j) * 3.4 : 0), y + (isNew ? (1 - j) * 5.2 - Math.sin(snap * Math.PI) * 0.16 : Math.sin(snap * Math.PI) * 0.12 * (1 - Math.abs(i - 3) * 0.2)), isNew ? (1 - j) * 4.4 : 0); u.rotation.set(isNew ? (1 - j) * 1.1 : 0, isNew ? (1 - j) * -2.4 : 0, isNew ? (1 - j) * 0.7 : 0); u.visible = !isNew || p > 0.09;
          const r = org.parts.rods[i]; r.visible = !isNew || snap > 0; a.set(0, top.y, 0); b.set(ux, u.position.y + 0.56, 0); if (isNew) b.lerpVectors(a, b, ease(snap)); strut(r, a, b);
          org.parts.posts[i].scale.y = Math.max(0.05, y - 0.72); org.parts.caps[i].position.y = Math.max(0.1, y - 0.66); org.parts.posts[i].visible = org.parts.caps[i].visible = !isNew || snap > 0.5;
          const hop = clamp((p - 0.255 - i * 0.006) / 0.035); heads[i].visible = p > 0.24; heads[i].position.set(ux, u.position.y + 0.57 + Math.sin(hop * Math.PI) * 1.1 + (calm || hop < 1 ? 0 : Math.max(0, Math.sin(t * 4 - i * 0.9)) * 0.16), 0); heads[i].scale.setScalar(Math.max(0.001, pop(hop * 2)) * 1.05);
        });
        flag.node.position.set(0, org.parts.lead.position.y + 0.6, 0); flag.node.scale.setScalar(Math.max(0.001, clamp(up * 2))); flag.raise(clamp(up), T); flag.node.visible = p > 0.262;
      }
      // CERC: take a system apart, then a branch merges into a shared project.
      const lab = p > 0.36 && p < 0.72; cubeAt.visible = lensAt.visible = plinth.visible = branchAt.visible = lab; if (lab) {
        const s = Math.max(0.001, pop((p - 0.375) / 0.05)), e = ease((p - 0.425) / 0.055) * (1 - 0.55 * ease((p - 0.52) / 0.05)); cube.explode(e, T); cubeAt.scale.setScalar(s * 0.92); cube.node.rotation.set(0.42, 0.6 + (calm ? 0 : t * 0.35) + p * 9, 0);
        const m = ease((p - 0.43) / 0.03) * (1 - ease((p - 0.52) / 0.03)), g = (p - 0.43) / 0.09; lensAt.visible = m > 0.01; lensAt.scale.setScalar(Math.max(0.001, m) * 1.05); lensAt.position.set(24 + Math.sin(g * 6.3 + T * 0.4) * 1.7, 3.9 + Math.cos(g * 5) * 0.75, 0.9); lensAt.rotation.set(-0.12, 0.15, 0.5 + Math.sin(g * 6) * 0.25);
        branches.grow(clamp((p - 0.5) / 0.085), T); const q = pop((p - 0.565) / 0.02); merged.node.visible = p > 0.565; merged.node.scale.setScalar(Math.max(0.001, q * 2.4)); merged.node.rotation.y = (1 - clamp(q)) * 4 + Math.sin(T * 1.6) * 0.3;
      }
      // URDC: search the rubble, find the training figure, watch the signals.
      const field = p > 0.62; if (!field) { beam.visible = false; rings.forEach((r) => { r.visible = false; }); } rubble.node.visible = lostAt.visible = scopeAt.visible = doorAt.visible = lead.visible = field; if (field) {
        const grow = pop((p - 0.63) / 0.045); rubble.node.scale.y = Math.max(0.001, grow); const seek = ease((p - 0.685) / 0.02) * (1 - ease((p - 0.772) / 0.015)), found = pop((p - 0.752) / 0.022);
        rings.forEach((r, i) => { const k = ((calm ? 0.2 : t * 0.45) + i / 3) % 1; r.visible = seek > 0.02; r.position.set(x + 0.6, robot.frame.position.y + 0.1, TRACK); r.scale.setScalar(0.5 + k * 4.2); r.material.opacity = (1 - k) * seek; });
        a.set(1.55, 0.26, 0).applyMatrix4(robot.frame.matrix); beam.visible = seek > 0.02; beam.position.copy(a); beam.rotation.set(0, 0.55 + Math.sin(T * 1.7 + p * 60) * 0.45, -0.2); beam.scale.setScalar(Math.max(0.001, seek)); beam.material.opacity = 0.4 * seek;
        const stand = clamp(found); lostAt.rotation.z = (1 - stand) * 1.5; lostAt.position.y = 0.05 + (1 - stand) * 0.22 + (calm ? 0 : Math.abs(Math.sin(t * 5)) * 0.14 * (p > 0.775 ? 1 : 0)); foundAt.visible = p > 0.752; foundAt.scale.setScalar(Math.max(0.001, found) * 1.7); foundAt.position.y = 2.15 + Math.sin(T * 2) * 0.08;
        const plug = ease((p - 0.785) / 0.035); scopeAt.scale.setScalar(Math.max(0.001, pop((p - 0.745) / 0.05)));
        if (plug > 0.01 && give < 0.5) { a.set(-1.0, 0.1, -0.3).applyMatrix4(robot.frame.matrix); b.set(55.6, 0.7, -2.8); b.lerpVectors(a, b, plug); lead.visible = true; lead.geometry.dispose(); lead.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(a.clone(), a.clone().add(V(-0.6, -0.5, -1)), b.clone().add(V(0, -0.3, 1.4)), b.clone()), 36, 0.05, 8); } else lead.visible = false;
        if (p > 0.76 && p < 0.96) { for (let j = 0; j < 3; j++) for (let i = 0; i < 90; i++) rows[j][i] = plug > 0.95 || p > 0.82 ? step(dist - (89 - i) * 0.035, j % 2 ? 0.5 : 0) * [1, 0.8, 0.6][j] + (calm ? 0 : Math.sin(i * 0.5 + t * 9 + j) * 0.035) : 0; scope.draw(rows, 1); }
      }

      // Camera
      const [si, sk] = along(SHOTS, p), e = ease(sk), far = tall ? mix(2.05, 1.72, ease((p - 0.33) / 0.05)) : clamp(1.75 / (w / h), 1, 1.35); eye.fromArray(SHOTS[si][1]).lerp(a.fromArray(SHOTS[si + 1][1]), e); aim.fromArray(SHOTS[si][2]).lerp(b.fromArray(SHOTS[si + 1][2]), e); eye.sub(aim).multiplyScalar(far).add(aim);
      if (tall) { const dx = clamp(x + 0.5 - aim.x, -3.2, 3.2) * 0.85 * ease((p - 0.325) / 0.03) * (1 - ease((p - 0.885) / 0.02)) * (p > 0.42 && p < 0.535 ? 0.35 : p > 0.52 && p < 0.6 ? 0.65 : 1); lag += (dx - lag) * (calm ? 1 : 0.12); eye.x += lag; aim.x += lag; const end = 1.9 * ease((p - 0.885) / 0.03); eye.x += end; aim.x += end; }
      const z = ease((p - 0.925) / 0.07); if (z > 0) { a.set(64, 2.2, -0.4); aim.lerp(a, ease(z * 2)); b.set(64, 2.2, -0.4 + 15 * far * (0.3 / 15) ** z); eye.lerp(b, ease(z * 1.8)); }
      const free = 1 - ease((p - 0.925) / 0.03); camera.position.copy(eye); camera.position.x += lean.x * 1.2 * free; camera.position.y = Math.max(0.5, camera.position.y - lean.y * 0.7 * free); camera.lookAt(aim);
      frameCamera(camera, { w, h, inset, side: tall ? 0 : 0.12, lift: tall ? 0.1 : 0, amount: free * ease(p / 0.05) });
    },
    dispose() { tag.map.dispose(); scope.map.dispose(); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m && m !== label) { m.map?.dispose(); m.dispose(); } }); }); },
  };
}
