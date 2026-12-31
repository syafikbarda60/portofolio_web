import Image from "next/image";
import { PERSONAL_INFO } from "@/data/portfolioData";

/**
 * About (ink world, 330vh). "It started with cables, not code." hangs huge at
 * the top (ColourWorlds) while the dark server is searched with a torch, takes
 * the plug, sparks and lights up, and the camera dives into its power light
 * (3D scene). The introduction is one solid card pinned at the foot
 * of the screen: photo and story together, so neither the giant words nor the
 * cable ever run through the copy. It fades in as the world arrives.
 */
export function AboutSection() {
  return (
    <section id="about" data-world="ink" className="ride relative h-[330vh]">
      <article
        id="story"
        data-tone="cream"
        className="sticky bottom-[7vh] grid max-w-[44rem] -rotate-1 gap-5 rounded-[28px] bg-bg p-5 text-fg sm:grid-cols-[auto_1fr] sm:gap-7 sm:p-7"
      >
        <h2 className="sr-only">It started with cables, not code.</h2>
        <div className="flex items-center gap-4 sm:block">
          <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-[18px] sm:w-40">
            <Image src="/syafik.jpg" alt="Syafik Barda" fill sizes="10rem" className="object-cover object-[63%_40%]" />
          </div>
          <div className="sm:hidden">
            <p className="type-ride text-2xl leading-none">Hi, I&apos;m Syafik.</p>
            <p className="mt-1 text-[13px] font-medium">{PERSONAL_INFO.institution}</p>
          </div>
        </div>
        <div className="grid content-center gap-3">
          <div className="hidden sm:block">
            <p className="type-ride text-[32px] leading-none">Hi, I&apos;m Syafik.</p>
            <p className="mt-1.5 text-sm font-medium">
              Computer Engineering, {PERSONAL_INFO.institution}. {PERSONAL_INFO.location}.
            </p>
          </div>
          <p className="text-[15px] leading-relaxed sm:text-base">
            Before university I kept a factory&apos;s network up at PT SidoAgung Farm: chasing slow links, rolling out
            new nodes, diagnosing hardware for the people on the floor.
          </p>
          <p className="text-[15px] font-bold leading-relaxed sm:text-base">
            That is where I learned that systems break in the field, not in the demo.
          </p>
          <p className="text-[13px] font-medium sm:text-sm">Bahasa Indonesia (native), English (professional).</p>
        </div>
      </article>
    </section>
  );
}
