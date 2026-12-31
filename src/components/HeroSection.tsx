"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import Magnet from "@/components/reactbits/Magnet";
import { StackStrip } from "@/components/StackStrip";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { PERSONAL_INFO } from "@/data/portfolioData";

const EASE = [0.22, 1, 0.36, 1] as const;

/** An inline link inside the introduction: underlined, the accent on hover. */
function Inline({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-fg underline decoration-line-strong decoration-1 underline-offset-[0.22em] transition-colors duration-200 hover:text-accent-text hover:decoration-accent"
    >
      {children}
    </Link>
  );
}

/**
 * Hero (red world). The giant name is the real h1 in the colour layer behind
 * the tower (ColourWorlds); here is only what people read and click, at the
 * foot of the screen, and the stack running past on an ink belt.
 */
export function HeroSection() {
  const reduceMotion = useReducedMotion();
  // The same props either way: dropping them after the reduced-motion setting
  // arrives would leave the copy stuck at its initial opacity of 0.
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: reduceMotion ? { duration: 0 } : { duration: 0.8, delay, ease: EASE },
  });

  return (
    <section id="hero" data-world="red" className="ride relative !pb-[13vh]">
      <div data-phone-fade className="grid gap-6">
        {/* Short on purpose: it sits under the giant name, clear of the orbit. */}
        <motion.p {...rise(0.9)} className="max-w-[24em] text-[18px] font-medium leading-snug text-fg sm:text-[19px]">
          I build web platforms, backend services, and the firmware that feeds them data{" "}
          <Inline href="/work/swadaya-panen">from the field</Inline>.
        </motion.p>

        <motion.div {...rise(1.05)} className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <Magnet padding={70} magnetStrength={5} disabled={reduceMotion}>
            <motion.a
              href="#projects"
              whileTap={{ scale: 0.97 }}
              className="pill group inline-flex min-h-[52px] items-center gap-2.5 bg-fg px-7 text-[15px] font-bold text-bg transition-transform duration-300 [transition-timing-function:cubic-bezier(.3,1.8,.5,1)] hover:-rotate-2 hover:scale-105"
            >
              View work
              <ArrowRight size={16} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
            </motion.a>
          </Magnet>
          <a
            href={`mailto:${PERSONAL_INFO.email}`}
            className="text-sm text-fg underline decoration-line-strong underline-offset-4 transition-colors duration-200 hover:text-accent-text"
          >
            {PERSONAL_INFO.email}
          </a>
        </motion.div>
      </div>

      {/* The stack runs past on an ink belt across the seam into About. */}
      <div data-tone="ink" className="belt">
        <StackStrip />
      </div>
    </section>
  );
}
