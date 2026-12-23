"use client";

import React from "react";
import { Reveal } from "@/components/ui/Reveal";
import { Figure } from "@/components/ui/Figure";
import { ShatterGlass } from "@/components/ShatterGlass";
import { EXPERIENCES, type ProjectItem } from "@/data/portfolioData";

export function Approach({ projects }: { projects: ProjectItem[] }) {
  // Each project's last screenshot: the tunnel already showed the first ones.
  const images = projects.filter((p) => p.shots?.length).map((p) => p.shots!.at(-1)!);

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
      <ShatterGlass images={images} />

      {/* Pulled up over the end of the glass band, so the figures rise while
          the last shards are still falling behind them. */}
      <section aria-label="In numbers" className="relative pb-24 sm:pb-36" style={{ marginTop: "-60vh" }}>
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
