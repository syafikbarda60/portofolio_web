"use client";

import React, { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { StoryMark } from "@/components/three/StoryField";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A pane of glass that holds together at first, then shatters as the page
 * scrolls. The bigger shards each reflect one project's screenshot, faint
 * while the pane is whole and clear once it has broken apart; the shards
 * drift at different depths, so the break doubles as a parallax.
 *
 * Geometry is in pane units (160 x 100): radial cracks from an impact point,
 * cut by jittered rings, each cell clipped to the pane rectangle.
 */

const W = 160;
const H = 100;
const IMPACT = { x: 94, y: 44 };
const SPOKES = 11;
const RINGS = [0, 10, 26, 50, 400]; // the last ring lies past every edge

type Pt = { x: number; y: number };

// Deterministic, so the server and client render the same shards.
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
    [(p) => p.x >= 0, (a, b) => ({ x: 0, y: a.y + ((b.y - a.y) * (0 - a.x)) / (b.x - a.x) })],
    [(p) => p.x <= W, (a, b) => ({ x: W, y: a.y + ((b.y - a.y) * (W - a.x)) / (b.x - a.x) })],
    [(p) => p.y >= 0, (a, b) => ({ x: a.x + ((b.x - a.x) * (0 - a.y)) / (b.y - a.y), y: 0 })],
    [(p) => p.y <= H, (a, b) => ({ x: a.x + ((b.x - a.x) * (H - a.y)) / (b.y - a.y), y: H })],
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

export type Shard = {
  poly: Pt[];
  c: Pt; // centroid (vertex mean is enough for a transform origin)
  box: { x: number; y: number; w: number; h: number };
  area: number;
  r: number[]; // per-shard randoms for depth and spin
};

export function buildShards(): Shard[] {
  const rand = rng(7);
  const angles = Array.from({ length: SPOKES }, (_, j) => ((j + 0.15 + rand() * 0.7) / SPOKES) * Math.PI * 2);
  const vertex = Array.from({ length: RINGS.length }, (_, k) =>
    angles.map((a) => {
      const r = RINGS[k] * (k === 0 || k === RINGS.length - 1 ? 1 : 0.82 + rand() * 0.36);
      return { x: IMPACT.x + Math.cos(a) * r, y: IMPACT.y + Math.sin(a) * r };
    })
  );
  const shards: Shard[] = [];
  for (let k = 0; k < RINGS.length - 1; k++) {
    for (let j = 0; j < SPOKES; j++) {
      const n = (j + 1) % SPOKES;
      // Rounded: server and browser must print identical coordinates.
      const poly = clipToPane([vertex[k][j], vertex[k][n], vertex[k + 1][n], vertex[k + 1][j]]).map((p) => ({
        x: Math.round(p.x * 100) / 100,
        y: Math.round(p.y * 100) / 100,
      }));
      if (poly.length < 3 || area(poly) < 1) continue;
      const xs = poly.map((p) => p.x);
      const ys = poly.map((p) => p.y);
      const box = { x: Math.min(...xs), y: Math.min(...ys), w: 0, h: 0 };
      box.w = Math.max(...xs) - box.x;
      box.h = Math.max(...ys) - box.y;
      shards.push({
        poly,
        c: { x: xs.reduce((a, b) => a + b) / xs.length, y: ys.reduce((a, b) => a + b) / ys.length },
        box,
        area: area(poly),
        r: [rand(), rand(), rand(), rand(), rand()],
      });
    }
  }
  return shards;
}

const SHARDS = buildShards();
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

export function ShatterGlass({ images }: { images: string[] }) {
  const root = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  // The largest shards carry the reflections, one project each.
  const bySize = [...SHARDS.keys()].sort((a, b) => SHARDS[b].area - SHARDS[a].area);
  const imageOf = new Map(bySize.slice(0, images.length).map((s, i) => [s, images[i]]));

  useGSAP(
    () => {
      const pane = root.current!.querySelector<HTMLElement>("[data-pane]")!;
      const shards = gsap.utils.toArray<HTMLElement>("[data-shard]");
      const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });

      shards.forEach((el, i) => {
        const s = SHARDS[i];
        const [depth, spinX, spinY, spinZ, push] = s.r;
        const dx = s.c.x - IMPACT.x;
        const dy = s.c.y - IMPACT.y;
        const len = Math.hypot(dx, dy) || 1;
        // Further from the impact flies further; near shards (depth ~1)
        // also come toward the reader and rise faster: the parallax.
        // Shards with a reflection stay nearer the middle so they end in view.
        const far = (0.12 + (len / W) * 0.55 + push * 0.18) * (imageOf.has(i) ? 0.5 : 1);
        tl.to(
          el,
          {
            x: () => (dx / len) * far * pane.offsetWidth,
            y: () => (dy / len) * far * pane.offsetHeight * 1.2 - depth * window.innerHeight * 0.35,
            z: (depth - 0.35) * 520,
            rotationX: (spinX - 0.5) * 80,
            rotationY: (spinY - 0.5) * 80,
            rotation: (spinZ - 0.5) * 36,
            duration: 1,
          },
          0.15
        );
      });
      // The cracks sharpen first, then the pane comes apart.
      tl.to("[data-crack]", { attr: { "stroke-opacity": 0.45 }, duration: 0.15, ease: "none" }, 0);
      tl.to("[data-reflection]", { opacity: 0.9, duration: 0.55 }, 0.15);
      tl.to("[data-sheen]", { backgroundPosition: "100% 0%", duration: 1.15, ease: "none" }, 0);

      if (reduceMotion) {
        tl.progress(1);
        return;
      }
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        animation: tl,
        invalidateOnRefresh: true,
      });
    },
    { scope: root, dependencies: [reduceMotion] }
  );

  const glass = "color-mix(in srgb, var(--fg) 5%, transparent)";
  const sheen =
    "linear-gradient(115deg, transparent 35%, color-mix(in srgb, var(--fg) 16%, transparent) 46%, transparent 52%, color-mix(in srgb, var(--fg) 7%, transparent) 58%, transparent 66%)";

  return (
    <section ref={root} aria-hidden className="relative" style={{ height: reduceMotion ? "100vh" : "260vh" }}>
      {/* The narrator cloud rests (dust is invisible) while the glass plays. */}
      <StoryMark shape="dust" at="100%" />
      <div className="sticky top-0 flex h-[100dvh] items-center justify-center overflow-hidden">
        <div
          data-pane
          className="relative"
          style={{ width: "min(88%, 110vh)", aspectRatio: `${W} / ${H}`, perspective: "1200px" }}
        >
          {SHARDS.map((s, i) => {
            const clip = `polygon(${s.poly.map((p) => `${pct(p.x, W)} ${pct(p.y, H)}`).join(", ")})`;
            const src = imageOf.get(i);
            return (
              <div
                key={i}
                data-shard
                className="absolute inset-0 will-change-transform"
                style={{ clipPath: clip, backgroundColor: glass, transformOrigin: `${pct(s.c.x, W)} ${pct(s.c.y, H)}` }}
              >
                {src && (
                  <div
                    data-reflection
                    className="absolute"
                    style={{
                      left: pct(s.box.x, W),
                      top: pct(s.box.y, H),
                      width: pct(s.box.w, W),
                      height: pct(s.box.h, H),
                      opacity: 0.05,
                    }}
                  >
                    <Image src={src} alt="" fill sizes="40vw" className="photo object-cover object-top" />
                  </div>
                )}
                {/* One streak of light across the whole pane, so it reads as
                    a single sheet while whole; it slides as the glass turns. */}
                <div
                  data-sheen
                  className="absolute inset-0"
                  style={{ backgroundImage: sheen, backgroundSize: "250% 100%", backgroundPosition: "0% 0%" }}
                />
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                  <polygon
                    points={s.poly.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill="none"
                    stroke="var(--fg)"
                    data-crack
                    strokeOpacity={0.1}
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
