"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { useLenis } from "lenis/react";
import type { ProjectItem } from "@/data/portfolioData";
import { PROJECT_EVENT, ride } from "@/components/stack/StackCanvas";

const EASE = [0.22, 1, 0.36, 1] as const;

/** A line that swaps in letter by letter when it changes; it wraps between words. */
function Letters({ text }: { text: string }) {
  let n = 0;
  return (
    <span aria-label={text}>
      {text.split(" ").map((word, w) => [
        w > 0 && " ",
        <span
          key={w}
          aria-hidden
          className="inline-block overflow-hidden whitespace-nowrap pb-[0.08em] align-bottom"
        >
          {[...word].map((c) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: "110%", rotate: 8 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 0.6, delay: i * 0.02, ease: EASE }}
              >
                {c}
              </motion.span>
            );
          })}
        </span>,
      ])}
    </span>
  );
}

/**
 * Work (1000vh, pulled up 100vh; the first screen is the entrance): the
 * projects shoot out of the tower and spin to the front one by one, each
 * with its title in 3D letters (3D scene); the next colour opens as a circle
 * behind (ColourWorlds), and this caption names the one in front. The small
 * buttons jump to a project.
 */
export function ProjectsSection({ projects }: { projects: ProjectItem[] }) {
  const shown = projects.slice(0, 11); // the scene has eleven landing spots
  const [active, setActive] = useState(0);
  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<number>).detail);
    window.addEventListener(PROJECT_EVENT, on);
    return () => window.removeEventListener(PROJECT_EVENT, on);
  }, []);
  const p = shown[active] ?? shown[0];
  const tone = ride(p.id, p.title, active)[1];
  const lenis = useLenis();
  const jump = (i: number) => {
    const work = document.getElementById("projects")!,
      vh = innerHeight;
    const top =
      work.getBoundingClientRect().top +
      scrollY +
      vh +
      (work.offsetHeight - vh * 2) * (i / Math.max(1, shown.length - 1));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(top, { immediate: still });
    else scrollTo({ top, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section
      id="projects"
      data-world={tone}
      className="relative -mt-[100vh] h-[1000vh] text-fg transition-colors duration-500"
    >
      <h2 className="sr-only">Selected work</h2>
      <div
        id="now"
        className="sticky top-0 flex h-screen flex-wrap content-end items-end justify-between gap-4 px-[max(4vw,18px)] pb-[7vh]"
      >
        <div className="min-w-0 max-w-[min(30rem,100%)]" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={p.id}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <motion.p
                className="type-data text-fg-2"
                initial={{ opacity: 0, x: -12 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.4, ease: EASE },
                }}
              >
                {p.category}, {p.year}. {p.status}
              </motion.p>
              <h3 className="type-ride mt-2 text-[clamp(28px,3vw,42px)] leading-none">
                <Letters text={p.title} />
              </h3>
              <motion.p
                className="mt-2 text-[15px] leading-relaxed text-fg-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.45, delay: 0.15, ease: EASE },
                }}
              >
                {p.subtitle}
              </motion.p>
              {/* What it is built with, so the stack reads without opening the case study. */}
              <motion.ul
                aria-label="Built with"
                className="mt-3 flex flex-wrap gap-1.5 text-[13px] font-bold"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.45, delay: 0.25 } }}
              >
                {p.techStack.slice(0, 5).map((t) => (
                  <li key={t} className="pill border border-current/25 px-2.5 py-1">
                    {t}
                  </li>
                ))}
              </motion.ul>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="grid justify-items-end gap-1.5">
          <div className="hidden md:flex">
            {shown.map((q, i) => (
              <button
                key={q.id}
                type="button"
                title={q.title}
                aria-label={`Go to ${q.title}`}
                aria-current={i === active || undefined}
                onClick={() => jump(i)}
                className="tick h-11 w-7 cursor-pointer"
              />
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
          {[
            [p.liveUrl, "Live site"],
            [p.githubUrl, "Code"],
          ].map(
            ([href, label]) =>
              href && (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${p.title}: ${label}`}
                  className="pill inline-flex min-h-[52px] items-center gap-2 border-2 border-current px-5 text-[15px] font-bold transition-transform duration-300 hover:-rotate-2"
                >
                  {label}
                  <ArrowUpRight size={15} weight="bold" />
                </a>
              ),
          )}
          <Link
            href={`/work/${p.id}`}
            aria-label={`Read the ${p.title} case study`}
            className="pill group inline-flex min-h-[52px] items-center gap-2 bg-fg px-6 text-[15px] font-bold text-bg transition-transform duration-300 [transition-timing-function:cubic-bezier(.3,1.8,.5,1)] hover:-rotate-2 hover:scale-105"
          >
            Read the case study
            <ArrowUpRight size={15} weight="bold" />
          </Link>
          </div>
        </div>
      </div>

    </section>
  );
}
