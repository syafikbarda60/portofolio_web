"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Shards of real glass falling through the scroll.
 *
 * Each shard is an extruded, bevelled piece of a broken pane in a physical
 * glass material: it refracts what is behind it (transmission, with a little
 * dispersion at the edges) and reflects an environment that is built from the
 * project screenshots, so the faces flash the work as they tumble. The larger
 * shards also carry a faint reflection of one project on their face.
 *
 * Behind the shards, the screenshots hang in a far layer that falls slower
 * than the glass: the parallax. Progress is how far `section` has scrolled,
 * counted from the moment it enters, so the first shards are already falling
 * in from above while the previous section leaves.
 */

const PANE_W = 160;
const PANE_H = 100;
const IMPACT = { x: 94, y: 44 };
const SPOKES = 11;
const RINGS = [0, 10, 26, 50, 400];

type Pt = { x: number; y: number };

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sutherland-Hodgman against the pane rectangle.
function clipToPane(poly: Pt[]): Pt[] {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p.x >= 0, (a, b) => ({ x: 0, y: a.y + ((b.y - a.y) * -a.x) / (b.x - a.x) })],
    [(p) => p.x <= PANE_W, (a, b) => ({ x: PANE_W, y: a.y + ((b.y - a.y) * (PANE_W - a.x)) / (b.x - a.x) })],
    [(p) => p.y >= 0, (a, b) => ({ x: a.x + ((b.x - a.x) * -a.y) / (b.y - a.y), y: 0 })],
    [(p) => p.y <= PANE_H, (a, b) => ({ x: a.x + ((b.x - a.x) * (PANE_H - a.y)) / (b.y - a.y), y: PANE_H })],
  ];
  let out = poly;
  for (const [inside, cut] of edges) {
    const src = out;
    out = [];
    src.forEach((cur, i) => {
      const prev = src[(i + src.length - 1) % src.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(cut(prev, cur));
    });
    if (out.length === 0) break;
  }
  return out;
}

const area = (p: Pt[]) =>
  Math.abs(p.reduce((s, a, i) => s + a.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * a.y, 0)) / 2;

/** One broken pane: radial cracks from an impact point, cut by rings. */
function breakPane(seed: number) {
  const rand = rng(seed);
  const angles = Array.from({ length: SPOKES }, (_, j) => ((j + 0.15 + rand() * 0.7) / SPOKES) * Math.PI * 2);
  const vertex = RINGS.map((ring, k) =>
    angles.map((a) => {
      const r = ring * (k === 0 || k === RINGS.length - 1 ? 1 : 0.82 + rand() * 0.36);
      return { x: IMPACT.x + Math.cos(a) * r, y: IMPACT.y + Math.sin(a) * r };
    })
  );
  const shards: { poly: Pt[]; area: number }[] = [];
  for (let k = 0; k < RINGS.length - 1; k++) {
    for (let j = 0; j < SPOKES; j++) {
      const n = (j + 1) % SPOKES;
      const poly = clipToPane([vertex[k][j], vertex[k][n], vertex[k + 1][n], vertex[k + 1][j]]);
      if (poly.length >= 3 && area(poly) >= 2) shards.push({ poly, area: area(poly) });
    }
  }
  return shards;
}

const texture = (src: string, w: number) =>
  src.startsWith("http") ? src : `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

// Screenshots in grey, like every photograph on the page. `uFacing` fades the
// face reflections when a shard turns edge-on, the way a reflection would.
const GREY_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const GREY_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uFacing;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    float g = dot(c, vec3(0.299, 0.587, 0.114));
    g = clamp((g - 0.5) * 1.08 + 0.5, 0.0, 1.0) * uDim;
    // Face reflections: faint head-on, strongest as the face turns away
    // (Fresnel), then gone when it is fully edge-on.
    float fres = smoothstep(0.02, 0.25, vFacing) * mix(1.0, 0.35, smoothstep(0.4, 1.0, vFacing));
    float a = uOpacity * mix(1.0, fres, uFacing);
    gl_FragColor = vec4(vec3(g), a);
    #include <colorspace_fragment>
  }
`;

export function GlassShards({ images, section }: { images: string[]; section: RefObject<HTMLElement | null> }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el || images.length === 0) return;
    let disposed = false;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (disposed) return;
      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return;
      }
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
      // Opaque, in the page colour: with a transparent clear, three.js fills
      // the transmission buffer with half-white and the glass turns milky.
      // The stage's feathered edges blend the canvas into the page instead.
      const readBg = () =>
        renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#0b0b0c", 1);
      readBg();
      const themeObserver = new MutationObserver(readBg);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      const scheme = window.matchMedia("(prefers-color-scheme: light)");
      scheme.addEventListener("change", readBg);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
      camera.position.set(0, 0, 13);
      const disposables: { dispose: () => void }[] = [];
      const keep = <T extends { dispose: () => void }>(d: T) => (disposables.push(d), d);
      const loader = new THREE.TextureLoader();
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#ff4d2e";

      const greyMat = (tex: import("three").Texture, o: { opacity: number; dim: number; facing: number; transparent: boolean }) =>
        keep(
          new THREE.ShaderMaterial({
            vertexShader: GREY_VERT,
            fragmentShader: GREY_FRAG,
            uniforms: {
              map: { value: tex },
              uOpacity: { value: o.opacity },
              uDim: { value: o.dim },
              uFacing: { value: o.facing },
            },
            transparent: o.transparent,
            depthWrite: !o.transparent,
            side: THREE.DoubleSide,
          })
        );

      // --- Textures ---------------------------------------------------------
      const textures = images.map((src) => {
        const tex = keep(loader.load(texture(src, 1080), () => !disposed && rebuildEnv()));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
      });

      // --- Environment: a dark room lined with the screenshots ---------------
      // What the glass reflects. Rebuilt as the screenshots arrive.
      const pmrem = keep(new THREE.PMREMGenerator(renderer));
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color("#050506");
      const envPlane = keep(new THREE.PlaneGeometry(1, 1));
      textures.forEach((tex, i) => {
        const a = (i / textures.length) * Math.PI * 2;
        const m = new THREE.Mesh(envPlane, greyMat(tex, { opacity: 1, dim: 0.9, facing: 0, transparent: false }));
        m.scale.set(4.2, 2.6, 1);
        m.position.set(Math.cos(a) * 6, (i % 3) - 1, Math.sin(a) * 6);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      });
      // Soft boxes for clean highlights, and one accent strip for a warm glint.
      const light = (color: string, intensity: number, w: number, h: number, pos: [number, number, number]) => {
        const mat = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
        const m = new THREE.Mesh(envPlane, mat);
        m.scale.set(w, h, 1);
        m.position.set(...pos);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      };
      light("#ffffff", 3.5, 6, 1, [0, 7, 2]);
      light("#ffffff", 1.6, 0.8, 5, [-7, 0, 3]);
      light(accent, 3, 0.5, 6, [7, -1, 1]);
      let envRT: import("three").WebGLRenderTarget | null = null;
      let envQueued = false;
      const rebuildEnv = () => {
        if (envQueued) return;
        envQueued = true;
        requestAnimationFrame(() => {
          envQueued = false;
          if (disposed) return;
          envRT?.dispose();
          envRT = pmrem.fromScene(envScene, 0.035);
          scene.environment = envRT.texture;
        });
      };
      rebuildEnv();

      // --- Far layer: the screenshots behind the glass ------------------------
      // Opaque, so the glass refracts them.
      const backGeo = keep(new THREE.PlaneGeometry(1, 1));
      const rand = rng(11);
      const back = textures.map((tex, i) => {
        const m = new THREE.Mesh(backGeo, greyMat(tex, { opacity: 1, dim: 0.2, facing: 0, transparent: false }));
        const w = mobile ? 3.4 : 4.6;
        m.scale.set(w, w * 0.62, 1);
        const lane = (i % 4) - 1.5;
        m.userData = { x: lane * (mobile ? 2.6 : 5.6) + (rand() - 0.5) * 1.5, y0: i * 1.6 + rand() * 1.2, z: -9 - rand() * 3 };
        m.rotation.set((rand() - 0.5) * 0.3, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.15);
        scene.add(m);
        return m;
      });
      const BACK_COLUMN = textures.length * 1.6 + 2;

      // --- Shards -----------------------------------------------------------
      const glass = keep(
        new THREE.MeshPhysicalMaterial({
          color: "#ffffff",
          metalness: 0,
          roughness: 0.02,
          transmission: 1,
          thickness: 1.1,
          ior: 1.5,
          dispersion: 5,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
          specularIntensity: 1,
          envMapIntensity: 1.25,
          attenuationColor: new THREE.Color("#e6eef0"),
          attenuationDistance: 6,
          side: THREE.DoubleSide,
        })
      );

      const panes = mobile ? [7] : [7, 19];
      const pieces = panes.flatMap((seed) => breakPane(seed));
      const SCALE = mobile ? 0.045 : 0.06;
      const DEPTH = 0.24;
      // The biggest pieces carry a project's reflection on their face.
      const withImage = new Set(
        [...pieces.keys()].sort((a, b) => pieces[b].area - pieces[a].area).slice(0, Math.min(pieces.length, images.length * 2))
      );
      let imageTurn = 0;

      const vh = () => 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const COLUMN = 3.2; // the fall column, in screen heights at the focal plane
      const shards = pieces.map((piece, i) => {
        const xs = piece.poly.map((p) => p.x);
        const ys = piece.poly.map((p) => p.y);
        const cx = xs.reduce((a, b) => a + b) / xs.length;
        const cy = ys.reduce((a, b) => a + b) / ys.length;
        const shape = new THREE.Shape(piece.poly.map((p) => new THREE.Vector2((p.x - cx) * SCALE, -(p.y - cy) * SCALE)));
        const geo = keep(
          new THREE.ExtrudeGeometry(shape, {
            depth: DEPTH,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.04,
            bevelSegments: 2,
            curveSegments: 1,
          })
        );
        geo.translate(0, 0, -DEPTH / 2);
        const mesh = new THREE.Mesh(geo, glass);

        if (withImage.has(i)) {
          const face = keep(new THREE.ShapeGeometry(shape));
          // UVs over the piece's bounding box, so the screenshot fills it.
          face.computeBoundingBox();
          const bb = face.boundingBox!;
          const uv = face.attributes.uv;
          const pos = face.attributes.position;
          for (let v = 0; v < uv.count; v++) {
            uv.setXY(v, (pos.getX(v) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(v) - bb.min.y) / (bb.max.y - bb.min.y));
          }
          const tex = textures[imageTurn++ % textures.length];
          const reflection = new THREE.Mesh(face, greyMat(tex, { opacity: 0.4, dim: 1, facing: 1, transparent: true }));
          reflection.position.z = DEPTH / 2 + 0.04;
          mesh.add(reflection);
        }

        const depth = rand(); // 0 far .. 1 near
        mesh.userData = {
          depth,
          xN: rand() * 2 - 1,
          y0: rand() * COLUMN,
          z: -4 + depth * 7,
          speed: 0.7 + depth * 0.6,
          rx: (rand() - 0.5) * Math.PI,
          ry: (rand() - 0.5) * Math.PI,
          rz: rand() * Math.PI * 2,
          sx: (rand() - 0.5) * 7,
          sy: (rand() - 0.5) * 6,
          sz: (rand() - 0.5) * 3,
        };
        scene.add(mesh);
        return mesh;
      });

      // --- Size -------------------------------------------------------------
      let aspect = 1;
      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        aspect = w / h;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      // --- Reader -----------------------------------------------------------
      const look = new THREE.Vector2();
      const pointer = new THREE.Vector2();
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      let visible = false;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      io.observe(el);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const clock = new THREE.Clock();
      let s = -1;

      renderer.setAnimationLoop(() => {
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        if (!visible || !section.current) return;

        // 0 as the section's top enters at the bottom of the screen, 1 as the
        // stage unpins: every shard is down before anything else scrolls in.
        const r = section.current.getBoundingClientRect();
        const H = window.innerHeight;
        const target = reduce ? 0.42 : Math.min(1, Math.max(0, (H - r.top) / r.height));
        s = s < 0 ? target : s + (target - s) * Math.min(1, dt * 5);

        look.lerp(pointer, 0.04);
        camera.position.x = look.x * 0.6;
        camera.position.y = -look.y * 0.35;
        camera.lookAt(0, 0, 0);

        const view = vh();
        const top = view / 2 + 1.5;
        // Long enough that the slowest, highest shard (speed 0.7) is gone by 1.
        const travel = (view * (COLUMN + 1) + 4) / 0.7;
        const idle = reduce ? 0 : t;

        for (const m of shards) {
          const u = m.userData;
          // Wider spread for near shards, since they see less of the screen.
          const halfW = ((view * aspect) / 2) * (1 - (u.z / camera.position.z) * 0.9) * 1.05;
          m.position.set(u.xN * halfW, top + u.y0 * view - s * travel * u.speed, u.z);
          m.rotation.set(
            u.rx + s * u.sx + idle * 0.05 * u.sz,
            u.ry + s * u.sy + idle * 0.04,
            u.rz + s * u.sz
          );
        }
        for (const m of back) {
          const u = m.userData;
          // The far layer is further away and has a shorter column: on screen it
          // falls at about half the glass's pace.
          m.position.set(u.x, view / 2 + 3 + u.y0 - s * (BACK_COLUMN + view + 6), u.z);
        }

        renderer.render(scene, camera);
      });

      cleanup = () => {
        renderer.setAnimationLoop(null);
        io.disconnect();
        ro.disconnect();
        themeObserver.disconnect();
        scheme.removeEventListener("change", readBg);
        window.removeEventListener("pointermove", onMove);
        envRT?.dispose();
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [images, section]);

  return <div ref={host} aria-hidden className="absolute inset-0 [&>canvas]:h-full [&>canvas]:w-full" />;
}
