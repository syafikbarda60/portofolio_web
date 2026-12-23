"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { Reveal } from "@/components/ui/Reveal";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/**
 * A chapter opener: the section's name at poster scale. GSAP SplitText
 * splits it into letters that rise in a stagger from behind each word's mask
 * the first time it scrolls into view; after that the title drifts a little
 * slower than the page, so it overlaps the seam into the section above and
 * the chapters read as layers rather than blocks. Titles inside a pinned
 * (sticky) stage skip the drift, which would slide them over the stage.
 */
export function ChapterTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reduceMotion) return;
      const split = SplitText.create(el, {
        type: "words,chars",
        mask: "words",
        autoSplit: true, // re-split once the web fonts settle or the width changes
        onSplit: (self) =>
          gsap.from(self.chars, {
            yPercent: 115,
            rotate: 6,
            duration: 1,
            ease: "expo.out",
            stagger: 0.028,
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          }),
      });

      let pinned = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (getComputedStyle(p).position === "sticky") pinned = true;
      }
      if (!pinned) {
        gsap.fromTo(
          el,
          { yPercent: 35 },
          {
            yPercent: -35,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      }
      return () => split.revert();
    },
    { scope: ref, dependencies: [reduceMotion] }
  );

  return (
    <h2 ref={ref} className={cn("type-chapter pb-[0.08em] text-fg", className)}>
      {children}
    </h2>
  );
}

interface SectionHeadingProps {
  title: React.ReactNode;
  lead?: string;
  /**
   * Interactive controls only (filters, tabs). Never a floating explainer
   * paragraph, which is what makes a section header read as templated.
   */
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({ title, lead, action, className }: SectionHeadingProps) {
  return (
    <div className={cn("mb-14 sm:mb-20", className)}>
      <ChapterTitle>{title}</ChapterTitle>
      {(lead || action) && (
        <Reveal distance={20} delay={0.15}>
          {lead && <p className="type-lead mt-6">{lead}</p>}
          {action && <div className="mt-9">{action}</div>}
        </Reveal>
      )}
    </div>
  );
}

/** Emphasis inside a headline. Same family, accent colour, never a second font. */
export function Em({ children }: { children: React.ReactNode }) {
  return <span className="text-accent-text">{children}</span>;
}
