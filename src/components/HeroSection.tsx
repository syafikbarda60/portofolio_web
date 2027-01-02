"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, EnvelopeSimple, FileArrowDown, GithubLogo, LinkedinLogo } from "@phosphor-icons/react";
import Magnet from "@/components/reactbits/Magnet";
import { StackStrip } from "@/components/StackStrip";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { EDUCATION_INFO, PERSONAL_INFO } from "@/data/portfolioData";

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
    <section id="hero" data-world="red" className="ride relative z-[1] !pb-[13vh]">
      <div data-phone-fade className="grid gap-6">
        {/* Short on purpose: it sits under the giant name, clear of the orbit. */}
        <motion.p {...rise(0.9)} className="max-w-[24em] text-[18px] font-medium leading-snug text-fg sm:text-[19px]">
          I build web platforms, backend services, and the firmware that feeds them data{" "}
          <Inline href="/work/swadaya-panen">from the field</Inline>.
        </motion.p>

        {/* The 30-second read: who, where, when free. Plain text on purpose.
            ponytail: hidden on portrait screens, where it runs into the 3D band; the
            About card and the short CV in Contact carry it there. */}
        <motion.p {...rise(0.97)} className="max-w-[34em] text-[15px] font-medium leading-relaxed text-fg portrait:hidden">
          Computer Engineering, {PERSONAL_INFO.institution}. Graduating {EDUCATION_INFO.period.split(" - ")[1]}. GPA{" "}
          {PERSONAL_INFO.gpa}. {PERSONAL_INFO.availability}.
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
          {/* Phones: icons only, so they share the row with View work. */}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm max-sm:gap-x-1">
            {(
              [
                [`mailto:${PERSONAL_INFO.email}`, PERSONAL_INFO.email, EnvelopeSimple],
                [PERSONAL_INFO.github, "GitHub", GithubLogo],
                [PERSONAL_INFO.linkedin, "LinkedIn", LinkedinLogo],
                ["/Syafik_Barda_CV.pdf", "CV (PDF)", FileArrowDown],
              ] as const
            ).map(([href, label, Icon]) => (
              <li key={label} className={href.startsWith("mailto") ? "max-sm:hidden" : undefined}>
                <a
                  href={href}
                  {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center text-fg underline decoration-line-strong underline-offset-4 transition-colors duration-200 hover:text-accent-text"
                >
                  <Icon size={22} className="sm:hidden" aria-hidden />
                  <span className="max-sm:sr-only">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>

      {/* The stack runs past on an ink belt across the seam into About. */}
      <div data-tone="ink" className="belt">
        <StackStrip />
      </div>
    </section>
  );
}
