"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Same as the `wide` variant in globals.css: only where a whole card fits on screen.
const WIDE = "(min-width: 1024px) and (min-height: 800px) and (prefers-reduced-motion: no-preference)";

/**
 * A sideways track held on screen (pinned) while the scroll slides the cards
 * past, in 3D: the card in the middle faces the reader full size, the others
 * turn away, sink back and dim (coverflow). Each card gets --d (-1..1, its
 * distance from the middle) and --a (|d|) for its own effects. A counter and
 * a bar show where the reader is. Elsewhere the cards simply follow one another.
 */
export function Track({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const total = React.Children.count(children);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(WIDE, () => {
        const el = ref.current!;
        const track = el.querySelector<HTMLElement>("[data-track]")!;
        const count = el.querySelector<HTMLElement>("[data-track-count]")!;
        const cards = [...track.children] as HTMLElement[];
        const dist = () => track.scrollWidth - innerWidth;
        const focus = () => {
          let near = 0, nearA = 2;
          cards.forEach((c, i) => {
            const r = c.getBoundingClientRect();
            const d = Math.max(-1, Math.min(1, (r.left + r.width / 2 - innerWidth / 2) / innerWidth));
            const a = Math.abs(d);
            gsap.set(c, { rotationY: d * -38, z: -a * 280, filter: `brightness(${1 - a * 0.3})` });
            c.style.setProperty("--d", d.toFixed(3));
            c.style.setProperty("--a", a.toFixed(3));
            if (a < nearA) [near, nearA] = [i, a];
          });
          count.textContent = String(near + 1).padStart(2, "0");
        };
        const scrollTrigger = { trigger: el, start: "top top", end: () => `+=${dist()}`, scrub: 0.5, invalidateOnRefresh: true };
        // focus on the tween's own ticks: the scrub keeps moving the track after the scroll stops.
        gsap.to(track, { x: () => -dist(), ease: "none", onUpdate: focus, scrollTrigger: { ...scrollTrigger, pin: true, onRefresh: focus } });
        gsap.fromTo(el.querySelector("[data-track-bar]"), { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger });
      });
      return () => mm.revert();
    },
    { scope: ref }
  );
  return (
    <div
      ref={ref}
      className="flex flex-col justify-center gap-[4vh] px-[max(4vw,18px)] py-[12vh] wide:h-svh wide:overflow-hidden wide:px-0 wide:py-0 wide:pt-[10vh] wide:[perspective:1600px]"
    >
      <div className="flex items-end justify-between gap-6 wide:px-[11vw]">
        {title}
        <p aria-hidden className="type-ride hidden shrink-0 text-[clamp(28px,3vw,52px)] leading-none tabular-nums wide:block">
          <span data-track-count>01</span>
          <span className="text-fg-3"> / {String(total).padStart(2, "0")}</span>
        </p>
      </div>
      <div data-track className="flex flex-col gap-10 wide:w-max wide:flex-row wide:items-stretch wide:gap-[3vw] wide:px-[12vw] wide:[transform-style:preserve-3d]">
        {children}
      </div>
      <div aria-hidden className="hidden h-[3px] overflow-hidden rounded-full bg-fg/15 wide:mx-[11vw] wide:block">
        <div data-track-bar className="h-full origin-left bg-fg" />
      </div>
    </div>
  );
}
