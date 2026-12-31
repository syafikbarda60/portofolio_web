// The "numbers" section. The four numbers are things in the field, the camera flies past them,
// and the last one is painted on a container door that the camera goes through.
//   p 0.00-0.16  first number: a monument on the horizon, the projects hop
//   p 0.26-0.40  second number: a wall with one tile per tool
//   p 0.50-0.62  third number: painted on the ground, seen from above, one colour per domain
//   p 0.62-1.00  fourth number: on the ship's container. The doors open and we go in
import * as THREE from 'three';
import { digitGeometries } from './digits.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const drop = (k) => { k = clamp(k); return k < 0.55 ? (k / 0.55) ** 2 : 1 - Math.abs(Math.sin(((k - 0.55) / 0.45) * Math.PI)) * 0.16 * (1 - k) * 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const INK = '#141416', RED = '#d2300e', GOLD = '#f2b13c', GREEN = '#12463a', CREAM = '#f5f1e8';
// Which way a standing object faces, in ground coordinates (z is up).
const facing = (g, right, up, out) => { g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, out)); return g; };

export function createFlight({ ground, field, things, projects, M, stats, tools }) {
  const root = new THREE.Group(); ground.add(root);
  const flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const number = (text, material, height, depth) => {
    const g = new THREE.Group(), { geos, xs } = digitGeometries(text, depth), list = geos.map((geo, i) => { const m = new THREE.Mesh(geo, material); m.position.x = xs[i]; g.add(m); return m; });
    g.scale.setScalar(height); root.add(g); return { g, list };
  };

  /* 1: a monument behind the field. */
  const one = number(stats[0], flat(RED), 4.3, 0.3); one.g.position.set(5.6, 12, 0); facing(one.g, V(1, 0, 0), V(0, 0, 1), V(0, -1, 0));

  /* 2: a wall of tools. */
  const wall = facing(new THREE.Group(), V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)); wall.position.set(11.4, 3.5, 0); root.add(wall);
  const total = Number(stats[1]) || 0, cols = Math.max(1, Math.ceil(total / 4)), size = 1.02, tones = [[INK, CREAM], [RED, CREAM], [GOLD, INK], [GREEN, CREAM]];
  const atlas = document.createElement('canvas'), cw = 256; atlas.width = cw * 8; atlas.height = cw * Math.max(1, Math.ceil(total / 8));
  const map = new THREE.CanvasTexture(atlas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.55 }), sides = tones.map(([c]) => flat(c));
  const rowsN = atlas.height / cw, tone = (i) => (i * 7 + Math.floor(i / cols) * 2) % 4;
  const paintAtlas = () => {
    const g = atlas.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < total; i++) {
      const x = (i % 8) * cw, y = Math.floor(i / 8) * cw, [bg, fg] = tones[tone(i)]; g.fillStyle = bg; g.fillRect(x, y, cw, cw); g.fillStyle = fg;
      const words = (tools[i] ?? '').split(' '); let s = 62; const f = () => { g.font = `800 ${s}px Archivo, Arial, sans-serif`; }; f(); while (words.some((w) => g.measureText(w).width > cw * 0.84) && s > 14) { s -= 2; f(); }
      if (tools[i]) words.forEach((w, j) => g.fillText(w, x + cw / 2, y + cw / 2 + (j - (words.length - 1) / 2) * s * 1.02)); else g.fillRect(x + cw * 0.36, y + cw * 0.36, cw * 0.28, cw * 0.28);
    }
    map.needsUpdate = true;
  };
  const tiles = Array.from({ length: total }, (_, i) => {
    const geo = new THREE.BoxGeometry(0.92, 0.92, 0.34), uv = geo.attributes.uv, cx = i % 8, cy = Math.floor(i / 8);
    for (let j = 16; j < 20; j++) uv.setXY(j, (cx + uv.getX(j)) / 8, 1 - (cy + 1 - uv.getY(j)) / rowsN);
    const s = sides[tone(i)], m = new THREE.Mesh(geo, [s, s, s, s, face, s]), row = 3 - Math.floor(i / cols), col = i % cols;
    m.userData = { x: (col - (cols - 1) / 2) * size, y: row * size + 0.5, d: col / cols + (3 - row) * 0.06 + ((i * 13) % 7) * 0.012 }; wall.add(m); return m;
  });
  const two = number(stats[1], flat(INK), 2.5, 0.3); two.g.position.set(11.4, 3.5, 4 * size + 0.02); facing(two.g, V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0));

  /* 3: painted on the ground, with a pool of colour under every project. */
  const three = number(stats[2], flat(INK), 6.6, 0.03); three.g.position.set(-9.6, 0.4, 0.06); facing(three.g, V(1, 0, 0), V(0, 1, 0), V(0, 0, 1));
  const pools = things.map((_, n) => {
    const c = { web: GREEN, iot: GOLD, app: RED }[projects[n].domain] ?? GREEN;
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(field[n][0], field[n][1], 0.012 + n * 0.0015); root.add(m); return m;
  });

  /* 4: the container on the ship (or on the last project when there is no ship). */
  const at = Math.max(0, projects.findIndex((q) => q.slug === 'whs-portal')), host = things[at], crate = new THREE.Group(); (host?.parts.ship ?? host?.node ?? root).add(crate);
  crate.position.set(0.15, 0.43, 0.42);
  const CW = 1.02, CH = 0.5, CD = 0.2, bar = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.metal); m.position.set(x, y, z); crate.add(m); };
  for (const y of [-CH / 2, CH / 2]) bar(CW + 0.04, 0.025, 0.03, 0, y, CD / 2); for (const x of [-CW / 2, CW / 2]) bar(0.03, CH, 0.03, x, 0, CD / 2);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CD), flat(RED)); shell.position.z = -0.012; shell.scale.set(0.999, 0.999, 0.86); crate.add(shell);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(CW * 0.985, CH * 0.985, CD * 0.7), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, toneMapped: false })); crate.add(inside);
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(CW * 0.985, CH * 0.985), inside.material.clone()); lid.material.side = THREE.FrontSide; lid.position.z = CD / 2 - 0.022; crate.add(lid);
  const door = document.createElement('canvas'); door.width = 2048; door.height = 1004; const doorMap = new THREE.CanvasTexture(door); doorMap.colorSpace = THREE.SRGBColorSpace; doorMap.anisotropy = 8;
  const paintDoor = () => {
    const g = door.getContext('2d'); g.fillStyle = RED; g.fillRect(0, 0, 2048, 1004);
    for (let x = 0; x < 2048; x += 64) { g.fillStyle = '#b8280a'; g.fillRect(x, 0, 14, 1004); g.fillStyle = '#e04a28'; g.fillRect(x + 32, 0, 6, 1004); }
    g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '850 880px Archivo, Arial, sans-serif'; g.fontStretch = 'expanded'; g.fillText(stats[3], 1024, 815);
    g.fillStyle = '#2a2a2e'; for (const x of [880, 940, 1108, 1168]) if (x) g.fillRect(x - 7, 0, 14, 60); g.fillRect(1020, 0, 8, 1004); doorMap.needsUpdate = true;
  };
  const doorMat = new THREE.MeshStandardMaterial({ map: doorMap, roughness: 0.55 }), back = flat('#8d1f08');
  const doors = [-1, 1].map((s) => {
    const pivot = new THREE.Group(), geo = new THREE.BoxGeometry(CW / 2, CH, 0.014), uv = geo.attributes.uv; for (let j = 16; j < 20; j++) uv.setX(j, uv.getX(j) / 2 + (s > 0 ? 0.5 : 0));
    const m = new THREE.Mesh(geo, [back, back, back, back, doorMat, back]); m.position.x = -s * CW / 4; pivot.position.set(s * CW / 2, 0, CD / 2 + 0.006); pivot.add(m); crate.add(pivot); return { pivot, s };
  });
  paintAtlas(); paintDoor(); document.fonts?.load('800 100px Archivo').then(() => { paintAtlas(); paintDoor(); }, () => {});

  /* Camera keys in ground coordinates: [p, eye, target, up]. The first is the page's normal camera. */
  const keys = [
    [0.15, null, null, null],
    [0.27, V(-9.5, 3.5, 3.1), V(11, 3.5, 2.9), V(0, 0, 1)],
    [0.41, V(-7.6, 3.5, 2.5), V(11, 3.5, 3.2), V(0, 0, 1)],
    [0.51, V(-1.5, 2.6, 28.5), V(-1.5, 2.9, 0), V(0, 1, 0)],
    [0.63, V(-1.5, 2.9, 26), V(-1.5, 3.2, 0), V(0, 1, 0)],
  ];
  const eye = V(0, 0, 0), aim = V(0, 0, 0), up = V(0, 1, 0), e2 = V(0, 0, 0), a2 = V(0, 0, 0), u2 = V(0, 0, 0), quat = new THREE.Quaternion(), s3 = V(1, 1, 1);
  const world = (k, eo, ao, uo, base, far) => {
    if (!k[1]) { eo.copy(base.eye); ao.copy(base.aim); uo.copy(base.up); return; }
    eo.copy(k[1]).sub(k[2]).multiplyScalar(far).add(k[2]); ground.localToWorld(eo); ground.localToWorld(ao.copy(k[2])); uo.copy(k[3]).transformDirection(ground.matrixWorld);
  };

  return {
    /** p: progress of the section. alive: 0 to 1, is the field on screen. Call after the objects are placed. Returns true when the camera is inside the container. */
    update({ p, alive, t, camera, calm }) {
      const on = alive > 0.5; root.visible = on; crate.visible = on && p > 0.4; if (!on) return false;
      // Phones are tall: bring the monument and the painted number to where the picture is.
      const tall = camera.aspect < 1; one.g.position.x = tall ? 1.4 : 5.6; one.g.scale.setScalar(tall ? 3.1 : 4.3); three.g.position.set(tall ? -1.5 : -9.6, tall ? 10.0 : 0.4, 0.06);   // phones: clear of the header
     
      one.list.forEach((m, i) => { const k = drop((alive - 0.62) / 0.3 - i * 0.14); m.visible = p < 0.45; m.position.y = (1 - k) * 4 + (calm ? 0 : Math.max(0, Math.sin(p * 75 - i * 1.2)) * 0.12 * (p > 0.015 && p < 0.14 ? 1 : 0)); });
      const w = (p - 0.15) / 0.17, fall = ease((p - 0.46) / 0.08); wall.visible = two.g.visible = p > 0.14 && p < 0.6;
      tiles.forEach((m, i) => { const q = m.userData, k = clamp(w * 1.9 - q.d), b = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, wave = calm ? 0 : Math.sin(t * 2.2 - q.x * 0.8 + q.y) * 0.12; m.position.set(q.x, q.y - (1 - b) * 6, wave); m.rotation.set(0, (1 - ease(k)) * 4 + (calm ? 0 : Math.max(0, Math.sin(t * 0.9 - i * 1.7) - 0.965) * 90 * 0.7), 0); m.scale.setScalar(Math.max(0.001, clamp(k * 3) * (1 - fall))); });
      two.list.forEach((m, i) => { m.position.y = (1 - drop((p - 0.27 - i * 0.02) / 0.07)) * 5; m.scale.setScalar(Math.max(0.001, 1 - fall)); });
      const c = ease((p - 0.43) / 0.08), gone = 1 - ease((p - 0.66) / 0.06); three.g.visible = c > 0.01 && gone > 0.01; const big = camera.aspect < 1 ? 5 : 6.6; three.g.scale.set(big * Math.max(0.001, c * gone), big, big);
      pools.forEach((m, n) => { const k = clamp(((p - 0.45) / 0.09) * 1.6 - (n % 5) * 0.12), b = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; m.visible = k > 0 && gone > 0.01; m.scale.setScalar(Math.max(0.001, (1.42 + (calm ? 0 : Math.sin(t * 1.8 + n) * 0.06)) * b * gone)); });

      if (p <= 0.15) { if (camera.near !== 0.1) { camera.near = 0.1; camera.updateProjectionMatrix(); } return false; }
      const near = p > 0.7 ? 0.004 : 0.1; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
      const base = { eye: camera.position.clone(), aim: V(0, 0, 0), up: V(0, 1, 0) }, far = camera.aspect < 1 ? 1.95 : clamp(1.6 / camera.aspect, 0.9, 1.4);
      const swing = ease((p - 0.855) / 0.075); doors.forEach((d) => { d.pivot.rotation.y = d.s * swing * 1.95; }); shell.visible = swing < 0.001; lid.visible = p < 0.9;
      let i = 0; while (i < keys.length - 1 && p > keys[i + 1][0]) i++;
      if (i < keys.length - 1) { const k = ease((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); world(keys[i], eye, aim, up, base, far); world(keys[i + 1], e2, a2, u2, base, far); eye.lerp(e2, k); aim.lerp(a2, k); up.lerp(u2, k); }
      else {
        // The zoom: distance shrinks by a constant ratio, so it feels like one steady push.
        world(keys[i], eye, aim, up, base, far); crate.updateWorldMatrix(true, false); crate.matrixWorld.decompose(a2, quat, s3); const out = V(0, 0, 1).applyQuaternion(quat), s = s3.x, wide = Math.max(1, 1.5 / camera.aspect);
        const k = ease((p - 0.63) / 0.17), z = clamp((p - 0.74) / 0.19), d = z < 1 ? 14 * wide * (0.62 / 14) ** ease(z) : 0.62 * wide * (1 - ease((p - 0.93) / 0.05));
        e2.copy(a2).addScaledVector(out, (d + CD / 2 - 0.05) * s); e2.y += Math.sin(Math.PI * clamp(k)) * 1.2 + d * s * 0.2 * (1 - ease((p - 0.8) / 0.08)); u2.set(0, 1, 0).applyQuaternion(quat);
        eye.lerp(e2, k); aim.lerp(a2, ease(k * 1.4)); up.lerp(u2, k);
        if (p > 0.97) aim.copy(eye).sub(out);
      }
      camera.position.copy(eye); camera.up.copy(up.normalize()); camera.lookAt(aim); camera.up.set(0, 1, 0);
      return p > 0.915;
    },
    /** Extra height for project n while the first number lands. */
    hop: (n, p) => Math.sin(Math.PI * clamp((p - 0.02 - n * 0.0085) / 0.03)) * 1.1,
    dispose() { map.dispose(); doorMap.dispose(); },
  };
}
