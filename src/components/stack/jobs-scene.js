// Inside the container: two jobs, shown as work being done. p runs 0 to 1 over the whole section.
//   0.00-0.05 lights on   0.05-0.22 the crane sorts a messy site   0.22-0.45 the CMS publishes three crates
//   0.45-0.52 zoom into the green card, which becomes the next world
//   0.52-0.60 the factory rises   0.60-0.73 nodes go online   0.73-0.91 a jam builds up and is cleared   0.92-1 zoom into a gold lamp
import * as THREE from 'three';
import { buildProject } from './project-models.js';
import { C, sign, jobMaterials, buildRoom, buildSite, buildCrate, buildBadge, buildConveyor, buildPress, buildCrane, buildFactory, buildSilos, buildNetNode, buildLatency, buildRack } from './job-models.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, pop = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

export function createJobs({ env, titles, label }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.02, 90), M = jobMaterials(), signs = [];
  scene.environment = env; scene.background = new THREE.Color(C.ink); scene.fog = new THREE.Fog(C.ink, 0, 1);
  const key = new THREE.DirectionalLight('#fff1dd', 2), warm = [-3.4, 3.4].map((x) => { const l = new THREE.PointLight('#ffd9a0', 0, 16, 1.5); l.position.set(x, 6.2, 1.5); return l; }); key.position.set(-3, 7, 9);
  const A = new THREE.Group(), B = new THREE.Group(); A.add(...warm); scene.add(key, A, B);
  const paint = (lines, o, w, h, parent) => { const s = sign(lines, o); signs.push(s); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: s.map, transparent: !o.bg, roughness: 0.7 })); parent.add(m); return m; };
  // label: the visitor's parcel material; without one (no receipt on this site) the parcel stays hidden.
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.33, 1, 0.42), label ? [M.red, M.red, M.red, M.red, label, label] : M.red); if (label) scene.add(parcel);

  /* Job 1 */
  const room = buildRoom(M), site = buildSite(M), belt = buildConveyor(M), press = buildPress(M), crane = buildCrane(M), siteAt = new THREE.Group();
  const title = paint(titles[0].split(' '), { w: 1240, h: 900, max: 0.98, pad: 0.02 }, 6.1, 4.43, A); siteAt.add(site.node); A.add(room.node, siteAt, belt.node, press.node, crane.node);
  const ship = buildProject('whs-portal', M), shipAt = new THREE.Group(); shipAt.add(ship.node); shipAt.position.set(-0.78, 0.12, 0.62); shipAt.rotation.set(0.24, 0.4, 0); site.node.add(shipAt);
  const crates = [['News', C.cream, C.ink], ['Portfolio', C.gold, C.ink], ['Reports', C.green, C.cream]].map((a) => { const c = buildCrate(...a), badge = buildBadge(M); signs.push(c); c.node.add(badge.node); A.add(c.node); return { ...c, badge: badge.node }; });
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C.green, toneMapped: false, transparent: true, opacity: 0, fog: false })); flood.position.z = 0.52; crates[2].node.add(flood);
  const dust = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + rnd(i) * 0.05, 10, 8), i % 2 ? M.gold : M.shell); m.userData.d = V((rnd(i + 5) - 0.5) * 3.4, 0.6 + rnd(i + 9) * 1.4, rnd(i + 14) * 2.2); A.add(m); return m; });

  /* Job 2 */
  const land = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1c5a4b', roughness: 1 })); B.add(land);
  const mill = buildFactory(M), silos = buildSilos(M), rack = buildRack(M), lat = buildLatency(M); B.add(mill.node, silos.node, rack.node, lat.node);
  const wall = paint((([a, ...r]) => [a.length < 4 && r.length > 1 ? `${a} ${r.shift()}` : a, ...r])(titles[1].split(' ')), { w: 1700, h: 520, max: 0.96, pad: 0.03, fg: C.ink, align: 'center' }, 8.5, 2.6, mill.node); wall.position.set(0, 1.6, 1.32);
  const count = 6, nodes = Array.from({ length: count }, () => { const n = buildNetNode(M); B.add(n.node); return n; });
  const wire = new THREE.Mesh(new THREE.BufferGeometry(), M.red), bypass = new THREE.Mesh(new THREE.BufferGeometry(), M.gold); wire.frustumCulled = bypass.frustumCulled = false; B.add(wire, bypass);
  const dots = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), M.led); B.add(m); return m; }), extra = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), M.led); B.add(m); return m; });
  const off = new THREE.Color('#3b2a22'), gold = new THREE.Color(C.gold), red = new THREE.Color('#ff4a22'), grey = new THREE.Color('#77777d'), world = { ink: new THREE.Color(C.ink), red: new THREE.Color('#5a1507'), green: new THREE.Color(C.green), gold };
  document.fonts?.load('800 100px Archivo').then(() => signs.forEach((s) => s.redraw()), () => {});

  /* Two layouts: wide screens and phones. */
  let tall = null, L = null, path = null, over = null;
  const layout = (isTall) => {
    tall = isTall;
    L = tall ? { eye: V(0, 4.6, 23), aim: V(0, 3.7, -2), site: V(0, 4.75, -2.6), siteS: 0.94, title: V(0, 8.35, -4.36), titleS: 0.8, belt: 1.35, press: -0.9, pressS: 0.64, room: [0.52, 1.72], eye2: V(0, 11, 26), aim2: V(0, 1.9, 0), mill: V(0, 0, -4.4), millS: 0.76, silo: V(0.2, 0, -8), rack: V(-2.3, 0, 3.6), rackS: 0.62, pts: [[-1.2, 1.4], [0.9, 0.4], [2.2, 2.2], [0.3, 3.6], [-0.9, 5.4], [1.9, 5.6]], nodeS: 0.86 }
      : { eye: V(0, 3.4, 13.4), aim: V(0, 3.2, -2), site: V(3.35, 4.0, -2.4), siteS: 1, title: V(-3.75, 4.5, -4.36), titleS: 0.84, belt: 1.0, press: -0.35, pressS: 0.78, room: [1, 1], eye2: V(0.4, 6.6, 15.2), aim2: V(0.2, 1.1, 0), mill: V(-2, 0, -3.6), millS: 1, silo: V(5.4, 0, -3.8), rack: V(-6.1, 0, 0.6), rackS: 0.82, pts: [[-3.7, 1.0], [-1.5, 2.6], [0.8, 0.9], [2.9, 2.7], [4.9, 0.8], [6.3, 2.9]], nodeS: 1 };
    room.node.scale.set(L.room[0], L.room[1], 1); siteAt.position.copy(L.site); siteAt.scale.setScalar(L.siteS); title.position.copy(L.title); title.scale.setScalar(L.titleS);
    belt.node.position.set(tall ? -1.6 : -3.6, L.belt, -0.2); press.node.position.set(L.press, L.belt - 0.2, -0.2); press.node.scale.setScalar(L.pressS); crane.node.position.set(0, tall ? 11.3 : 6.5, -1.5); crane.node.scale.x = tall ? 0.52 : 1; crane.parts.trolley.scale.x = tall ? 1 / 0.52 : 1;
    mill.node.position.copy(L.mill); mill.node.scale.setScalar(L.millS); silos.node.position.copy(L.silo); rack.node.position.copy(L.rack); rack.node.scale.setScalar(L.rackS); rack.node.rotation.y = 0.35;
    const P = L.pts.map(([x, z]) => V(x, 0.09, z)), all = [L.rack.clone().setY(0.09).add(V(0.6, 0, 0.7))]; P.forEach((q, i) => { all.push(all[all.length - 1].clone().lerp(q, 0.5).add(V(0, 0, i % 2 ? 0.45 : -0.35)), q); });
    path = new THREE.CatmullRomCurve3(all, false, 'catmullrom', 0.4); wire.geometry.dispose(); wire.geometry = new THREE.TubeGeometry(path, 220, 0.055, 8);
    const s = P[1].clone().setY(1.3), e = P[3].clone().setY(1.3); over = new THREE.CubicBezierCurve3(s, s.clone().add(V(0, 2.2, 0.8)), e.clone().add(V(0, 2.2, 0.8)), e); bypass.geometry.dispose(); bypass.geometry = new THREE.TubeGeometry(over, 60, 0.07, 10);
    nodes.forEach((n, i) => { n.node.position.set(L.pts[i][0], 0, L.pts[i][1]); }); lat.node.position.set(L.pts[2][0], 2.15 * L.nodeS, L.pts[2][1]);
    L.at = L.pts.map(([x, z]) => { let best = 0, d = 1e9; for (let k = 0; k <= 300; k++) { const q = path.getPointAt(k / 300), r = Math.hypot(q.x - x, q.z - z); if (r < d) { d = r; best = k / 300; } } return best; });
  };
  const eye = V(0, 0, 0), aim = V(0, 0, 0), tmp = V(0, 0, 0), tmp2 = V(0, 0, 0);

  const jobOne = (p, t, calm) => {
    // Lights: two flickers, then on. The fog lifts from the camera outwards.
    const on = p < 0.012 ? 0 : p < 0.018 ? 0.5 : p < 0.024 ? 0.06 : p < 0.03 ? 0.8 : p < 0.035 ? 0.25 : 1, lift = ease((p - 0.008) / 0.035);
    scene.environmentIntensity = 0.34 * on; key.intensity = 1.35 * on; warm.forEach((l) => { l.intensity = 34 * on; }); room.lamp.emissiveIntensity = 2.6 * on;
    scene.fog.color.copy(world.ink); scene.background.copy(world.ink); scene.fog.near = mix(0, 30, lift); scene.fog.far = mix(0.5, 60, lift);
    // The crane carries every block from the mess to its place.
    const b = (p - 0.055) / 0.165; let held = null;
    site.blocks.forEach((q, i) => {
      const k = clamp((b - i * 0.2) / 0.36), g = ease(k), sx = (tall ? 0.5 : 1);
      tmp.set((-5.6 + i * 1.7) * sx - 0.6, -3.0 + (i % 2) * 0.5 + (tall ? -0.2 : 0), 2.1 + (i % 3) * 0.5);
      q.m.position.set(mix(tmp.x, q.x, g), mix(tmp.y, q.y, g) + Math.sin(g * Math.PI) * 1.5, mix(tmp.z, 0.18, g)); q.m.rotation.set((1 - g) * (-0.9 + i * 0.4), (1 - g) * (0.6 - i * 0.5), (1 - g) * (i % 2 ? 0.5 : -0.4) + Math.sin(k * 12) * 0.05 * (1 - k));
      const snap = clamp((k - 0.9) / 0.1), hit = k >= 1 ? Math.max(0, 1 - (b - i * 0.2 - 0.36) * 9) : 0; q.m.material.color.copy(grey).lerp(q.color, ease(snap)); q.m.material.emissive.copy(q.color); q.m.material.emissiveIntensity = hit * 0.9; q.m.scale.setScalar(1 + hit * 0.07);
      if (k > 0.02 && k < 0.98) held = q.m;
    });
    const tr = crane.parts.trolley; if (held) { held.getWorldPosition(tmp); tr.position.x += ((tmp.x) / crane.node.scale.x - tr.position.x) * 0.35; crane.setDrop(clamp(crane.node.position.y - tmp.y - 0.35, 0.6, 9)); crane.node.position.z = mix(crane.node.position.z, tmp.z, 0.35); } else { tr.position.x += ((calm ? 0 : Math.sin(t * 0.6) * 2) - tr.position.x) * 0.04; crane.setDrop(1.1 + (calm ? 0 : Math.sin(t) * 0.1)); }
    const sail = ease((b - 0.62) / 0.2); shipAt.visible = sail > 0.01; shipAt.scale.setScalar(0.46 * Math.max(0.001, pop(sail))); ship.animate(calm ? 0.6 : t);
    // The CMS: slide in, get pressed, fly onto the site.
    let down = 0, puff = 0;
    crates.forEach((c, i) => {
      const k = (p - 0.225 - i * 0.05) / 0.115, a = ease(k / 0.42), f = ease((k - 0.62) / 0.38), [sx, sy] = site.slots[i], S = L.siteS;
      const hit = clamp(1 - Math.abs(k - 0.52) / 0.09); if (hit > down) { down = hit; } if (k > 0.52 && k < 0.8) puff = clamp((k - 0.52) / 0.26);
      tmp.set(mix(tall ? -5 : -9.5, L.press, a), L.belt + 0.4, -0.2); tmp2.set(L.site.x + sx * S, L.site.y + sy * S, L.site.z + 0.18);
      c.node.visible = k > 0; c.node.position.lerpVectors(tmp, tmp2, f); c.node.position.y += Math.sin(f * Math.PI) * 1.5; c.node.rotation.set(0, Math.sin(f * Math.PI) * 0.5, f * Math.PI * 2 * (i % 2 ? -1 : 1));
      const sq = 1 - ease(hit) * 0.24; c.node.scale.set(mix(1.2 / sq ** 0.5, site.slot[0] * S, f), mix(0.78 * sq, site.slot[1] * S, f), mix(0.8, 0.14, f));
      const g = pop((k - 0.55) / 0.12); c.badge.visible = k > 0.55; c.badge.scale.set(g / c.node.scale.x, g / c.node.scale.y, g / c.node.scale.z); c.badge.position.set(0.42, 0.42, 0.5 + 0.06 / c.node.scale.z);
    });
    press.parts.head.position.y = -ease(down) * (1.68 - (0.68 + 0.2) / L.pressS); belt.parts.bars.position.x = calm ? 0 : (t * 0.9) % 0.5;
    dust.forEach((m) => { m.visible = puff > 0 && puff < 1; m.position.set(L.press, L.belt + 0.2, 0.3).addScaledVector(m.userData.d, puff); m.position.y -= puff * puff * 1.3; m.scale.setScalar(1 - puff); });
    parcel.visible = true; parcel.position.set(tall ? -1.5 : -5.0 + ease((p - 0.03) / 0.2) * 0.3, L.belt + 0.42, tall ? 1.6 : 1.55); if (tall) parcel.position.y = 0.5; parcel.scale.setScalar(tall ? 0.6 : 0.78); parcel.rotation.set(0, tall ? 0.2 : 0.42, 0); if (!tall) parcel.position.y = 0.44;
    // Camera: step in, drift, then dive into the green card.
    eye.copy(L.eye); eye.z += (1 - ease(p / 0.08)) * 5; eye.x += Math.sin(p * 14) * (tall ? 0.25 : 0.9); aim.copy(L.aim); aim.x += Math.sin(p * 14) * 0.25;
    const z = ease((p - 0.45) / 0.065); crates[2].node.getWorldPosition(tmp); tmp.y -= 0.28 * L.siteS; const d = 13 * (0.12 / 13) ** z; tmp2.set(tmp.x, tmp.y, tmp.z + d + 0.09); eye.lerp(tmp2, ease(z * 2.2)); aim.lerp(tmp, ease(z * 2.6)); if (z > 0.9) aim.set(eye.x, eye.y, eye.z - 5);
    flood.material.opacity = ease((z - 0.72) / 0.22); flood.visible = z > 0.7; if (z > 0.75) crates[2].badge.visible = false;
  };

  const jobTwo = (p, t, calm) => {
    const q = (p - 0.515) / 0.485, up = (a, l = 0.1) => pop((q - a) / l); scene.background.copy(world.green); scene.fog.color.copy(world.green); scene.fog.near = tall ? 34 : 22; scene.fog.far = tall ? 70 : 44; scene.environmentIntensity = 0.55; key.intensity = 2.5; warm.forEach((l) => { l.intensity = 0; });
        mill.node.position.y = (1 - up(-0.01, 0.12)) * -5.2 * L.millS; mill.node.scale.y = L.millS * Math.max(0.05, up(-0.01, 0.12)); Object.values(silos.parts).forEach((s, i) => { const k = up(0.02 + i * 0.03, 0.1); s.scale.set(clamp(k * 1.6), Math.max(0.001, k), clamp(k * 1.6)); }); rack.node.scale.setScalar(Math.max(0.001, up(0.12, 0.07) * L.rackS));
    // Roll-out: the cable runs and every node it reaches wakes up.
    const run = clamp((q - 0.2) / 0.22) * 1.06, total = wire.geometry.index.count; wire.visible = run > 0.002; wire.geometry.setDrawRange(0, Math.floor((Math.min(1, run) * total) / 48) * 48);
    const jam = ease((q - 0.45) / 0.09) * (1 - ease((q - 0.67) / 0.08)), link = ease((q - 0.58) / 0.09); let live = 0;
    nodes.forEach((n, i) => { const k = clamp((run - L.at[i] + 0.02) / 0.05), s = up(0.13 + i * 0.012, 0.07) * L.nodeS; live += k; n.node.scale.setScalar(Math.max(0.001, s)); n.node.position.y = Math.sin(Math.PI * k) * 0.45; n.node.rotation.y = (1 - k) * 0.8 + (calm ? 0 : Math.sin(t * 0.8 + i) * 0.12); n.lamp.color.copy(off).lerp(i === 2 ? tmpC.copy(gold).lerp(red, jam) : gold, k); n.parts.bulb.scale.setScalar(1 + (calm ? 0 : Math.max(0, Math.sin(t * 4 - i * 0.9)) * 0.16 * k)); if (i === 2 && !calm) n.node.position.x = L.pts[2][0] + Math.sin(t * 38) * 0.035 * jam; });
    mill.glass.emissiveIntensity = (live / count) * 1.9 * (1 - jam * (calm ? 0 : 0.5 + 0.5 * Math.sin(t * 13)) * 0.7);
    // Traffic: it flows, piles up in front of node 3, then flows again.
    const stop = L.at[2] - 0.022; dots.forEach((m, i) => { const s = (i / dots.length + (calm ? 0.02 : t * 0.075)) % 1, rank = i % 13, s2 = s < L.at[3] ? Math.min(s, stop - rank * 0.0165) : s; const at = mix(s, s2, jam); m.visible = run > at && q < 0.94; path.getPointAt(clamp(at), m.position); m.position.y += 0.1 + (jam > 0.5 && s2 !== s && !calm ? Math.abs(Math.sin(t * 7 + i * 2)) * 0.12 : 0); });
    lat.node.visible = jam > 0.01; lat.setLevel(jam, calm ? 0 : t);
    bypass.visible = link > 0.01; bypass.geometry.setDrawRange(0, Math.floor((link * bypass.geometry.index.count) / 60) * 60); extra.forEach((m, i) => { m.visible = link > 0.98; over.getPoint(((calm ? 0 : t * 0.34) + i / 6) % 1, m.position); });
    parcel.visible = up(0.16, 0.06) > 0.01; parcel.position.copy(L.rack).add(tmp.set(0.05, 2.0 * L.rackS + 0.36, 0.2)); parcel.scale.setScalar(Math.max(0.001, up(0.16, 0.06)) * (tall ? 0.62 : 0.8)); parcel.rotation.set(0, 0.35, 0);
    // Camera: come down from above, follow the roll-out, lean in on the jam, dive into the last lamp.
    const come = ease(q / 0.17), follow = ease((q - 0.2) / 0.24), lean = ease((q - 0.44) / 0.1) * (1 - ease((q - 0.74) / 0.1)), s = tall ? 0.35 : 1;
    eye.copy(L.eye2); eye.y += (1 - come) * 9; eye.z += (1 - come) * 7; eye.x += mix(-1.8, 1.8, follow) * s * come; aim.copy(L.aim2); aim.x += mix(-0.5, 0.5, follow) * s;
    tmp.set(L.pts[2][0], 1.7, L.pts[2][1]); aim.lerp(tmp, lean * 0.62); tmp2.copy(tmp).add(V(tall ? 0.6 : 2.6, 2.2, tall ? 13.5 : 8.6)); eye.lerp(tmp2, lean * 0.8);
    const z = ease((q - 0.84) / 0.15), last = nodes[count - 1]; if (z > 0) { last.parts.bulb.getWorldPosition(tmp); const d = 14 * (0.27 / 14) ** z; tmp2.copy(tmp).add(V(0, d * 0.12 * (1 - z), d)); eye.lerp(tmp2, ease(z * 2)); aim.lerp(tmp, ease(z * 2.4)); if (z > 0) last.parts.bulb.scale.setScalar(1); }
  };
  const tmpC = new THREE.Color();

  return {
    scene, camera,
    update({ p, t, aspect, calm, lean }) {
      if ((aspect < 1) !== tall) layout(aspect < 1);
      if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
      const first = p < 0.515; A.visible = first; B.visible = !first; (first ? jobOne : jobTwo)(p, t, calm);
      const wide = aspect >= 1 ? clamp(1.6 / aspect, 0.92, 1.5) : clamp(0.46 / aspect, 0.8, 1.1); eye.sub(aim).multiplyScalar(wide).add(aim);
      const still = first ? 1 - ease((p - 0.45) / 0.04) : 1 - ease((p - 0.92) / 0.04); camera.position.copy(eye); camera.position.x += lean.x * 1.1 * still; camera.position.y -= lean.y * 0.6 * still; camera.lookAt(aim);
    },
    dispose() { signs.forEach((s) => s.map?.dispose()); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m && m !== label) { m.map?.dispose(); m.dispose(); } }); }); },
  };
}
