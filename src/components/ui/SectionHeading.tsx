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
 * the first time it scrolls into view; after that it leans with the speed of
 * the scroll and straightens when the page stops.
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

      // While the page moves, the title leans with the scroll's speed and
      // settles when it stops. It never moves off its line, so it can't
      // slide over the copy around it.
      const lean = gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3.out" });
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => lean(gsap.utils.clamp(-7, 7, self.getVelocity() / -300)),
        onToggle: (self) => !self.isActive && lean(0),
      });
      const settle = () => lean(0);
      ScrollTrigger.addEventListener("scrollEnd", settle);
      return () => {
        split.revert();
        st.kill();
        ScrollTrigger.removeEventListener("scrollEnd", settle);
      };
    },
    { scope: ref, dependencies: [reduceMotion], revertOnUpdate: true }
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
