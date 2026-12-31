"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Scroll reveal for a block of copy. Every child marked `data-rise` comes up
 * out of a slight blur and zooms in, in turn as the block enters, and goes back down when
 * the reader scrolls back above it (the scroll is the clock). Children marked
 * `data-line` are rules that draw from the left.
 */
export function Rise({
  children,
  className,
  start = "top 78%",
}: {
  children: React.ReactNode;
  className?: string;
  start?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reduceMotion) return;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start, toggleActions: "play none none reverse" },
        defaults: { ease: "expo.out" },
      });
      tl.from(el.querySelectorAll("[data-rise]"), {
        y: 46,
        scale: 0.86,
        transformOrigin: "0% 100%",
        opacity: 0,
        filter: "blur(8px)",
        duration: 1.1,
        stagger: 0.08,
        clearProps: "filter",
      });
      const lines = el.querySelectorAll("[data-line]");
      if (lines.length)
        tl.from(lines, { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, stagger: 0.07, ease: "power3.inOut" }, 0.15);
    },
    { scope: ref, dependencies: [reduceMotion], revertOnUpdate: true }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
