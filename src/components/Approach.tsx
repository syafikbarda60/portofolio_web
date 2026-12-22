"use client";

import React, { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Reveal } from "@/components/ui/Reveal";
import { Figure } from "@/components/ui/Figure";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { StoryMark } from "@/components/three/StoryField";
import { EXPERIENCES, type ProjectItem } from "@/data/portfolioData";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Where each screenshot floats in the band: left/top/width in % of the band,
// depth 0 (far: small, slow, faint) to 1 (near: big, fast, on top).
// ponytail: 11 hand-placed slots; projects past 11 reuse them in order.
const SLOTS = [
  { x: 3, y: 8, w: 22, d: 0.6 },
  { x: 30, y: 3, w: 14, d: 0.15 },
  { x: 49, y: 14, w: 26, d: 1 },
  { x: 80, y: 5, w: 16, d: 0.35 },
  { x: 13, y: 40, w: 15, d: 0.25 },
  { x: 35, y: 46, w: 20, d: 0.8 },
  { x: 64, y: 50, w: 14, d: 0.3 },
  { x: 81, y: 36, w: 17, d: 0.7 },
  { x: 1, y: 70, w: 18, d: 0.9 },
  { x: 26, y: 78, w: 13, d: 0.2 },
  { x: 57, y: 74, w: 22, d: 0.5 },
];

export function Approach({ projects }: { projects: ProjectItem[] }) {
  const band = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  // The work just seen in the corridor, now all at once and at depth: each
  // screenshot drifts at its own speed as the band scrolls past.
  useGSAP(
    () => {
      if (reduceMotion) return;
      gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
        const travel = 30 + Number(el.dataset.depth) * 110;
        gsap.fromTo(
          el,
          { yPercent: travel },
          {
            yPercent: -travel,
            ease: "none",
            scrollTrigger: { trigger: band.current, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    },
    { scope: band, dependencies: [reduceMotion] }
  );

  const tiles = projects
    .filter((p) => p.shots?.length)
    .map((p, i) => ({ src: p.shots!.at(-1)!, ...SLOTS[i % SLOTS.length] }));

  // Counted from the data, so the figures stay true as projects are added.
  const FIGURES = [
    { to: projects.length, label: "Projects built across web, IoT, and ML" },
    {
      to: new Set(projects.flatMap((p) => p.techStack)).size,
      label: "Languages, frameworks, and tools used across them",
    },
    {
      to: new Set(projects.map((p) => p.category)).size,
      label: "Domains: full-stack web, IoT and hardware, mobile and AI",
    },
    {
      to: EXPERIENCES.filter((e) => e.type === "Work Experience").length,
      label: "Industry roles in web development and IT operations",
    },
  ];

  return (
    <>
      <section ref={band} aria-hidden className="relative overflow-hidden"
        style={{ height: "clamp(80vh, 70vw, 110vh)" }}
      >
        {/* The narrator cloud rests (dust is invisible) while the screenshots
            pass, so it never draws over them. */}
        <StoryMark shape="dust" at="100%" />
        {tiles.map((t) => (
          <div
            key={t.src}
            data-depth={t.d}
            className="absolute overflow-hidden border border-line-strong bg-surface"
            style={{
              aspectRatio: "4 / 3",
              left: `${t.x}%`,
              top: `${t.y}%`,
              width: `max(7rem, ${t.w}%)`,
              opacity: 0.45 + t.d * 0.55,
              zIndex: Math.round(t.d * 10),
            }}
          >
            <Image src={t.src} alt="" fill sizes="26vw" className="photo object-cover object-top" />
          </div>
        ))}
      </section>

      <section aria-label="In numbers" className="relative pb-24 sm:pb-36">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <Reveal distance={36}>
            <dl className="grid grid-cols-1 gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {FIGURES.map((figure) => (
                <div key={figure.label} className="bg-bg px-1 pt-8 sm:px-7">
                  <dd className="type-display text-[clamp(3rem,5vw,4.5rem)] tabular-nums text-fg">
                    <Figure to={figure.to} duration={1.7} className="inline" />
                  </dd>
                  <dt className="mt-4 max-w-[24ch] pb-8 text-[13px] leading-relaxed text-fg-2">
                    {figure.label}
                  </dt>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>
    </>
  );
}
