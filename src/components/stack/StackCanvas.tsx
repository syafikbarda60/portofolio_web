"use client";

import { useEffect, useRef } from "react";

/** Fired on window with the index of the project in front (detail: number). */
export const PROJECT_EVENT = "stack:project";
/** Fired on window while the camera is inside the container and the screen is the scene's own (detail: boolean). */
export const INSIDE_EVENT = "stack:inside";

type Props = {
  sections: string[];
  /** At most 11, as used in /work/[slug], with the domain that colours them in the field. */
  projects: { slug: string; domain?: "web" | "iot" | "app" }[];
  /** The four numbers of the flight: projects, tools, domains, roles. */
  stats: [string, string, string, string];
  /** Names on the wall of tools. */
  tools: string[];
  /** Id of the two-jobs section (margin-top -100vh). */
  jobsSection: string;
  /** Painted on the container wall and on the factory. */
  jobTitles: [string, string];
};

export type Tone = "red" | "ink" | "gold" | "green" | "cream";

/** Short giant name and world colour per project, from the concept's prototype. */
const RIDE: Record<string, [string, Tone]> = {
  rangkul: ["Rangkul", "green"],
  sajiwa: ["Sajiwa", "gold"],
  drift: ["Drift", "red"],
  "creation-exam": ["Exam", "green"],
  "swadaya-panen": ["Panen", "gold"],
  "npk-monitoring": ["NPK", "red"],
  "rat-pest-detection": ["Rats", "cream"],
  "expense-tracker": ["Expense", "green"],
  sitiga: ["Sitiga", "gold"],
  "whs-portal": ["Maritime", "red"],
  "himaskom-profile": ["Himaskom", "cream"],
};
const TONES: Tone[] = ["green", "gold", "red", "cream"];
/** A project added later (admin) gets its first word and a colour in turn. */
export const ride = (slug: string, title: string, i: number): [string, Tone] =>
  RIDE[slug] ?? [title.split(" ")[0], TONES[i % TONES.length]];

/**
 * The one canvas for the page: fixed between the colour worlds (z 0) and
 * <main> (z 2). The scene loads after first paint; without WebGL a still
 * picture of the tower stands in the hero.
 */
export function StackCanvas(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const input = useRef(props);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let dead = false;
    let scene: { dispose(): void } | undefined;
    let unposter = () => {};
    // A fresh canvas per mount: Strict Mode mounts twice, and a disposed WebGL canvas can't be reused.
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    box.replaceChildren(canvas);

    import("./stack-scene.js")
      .then(({ createStackScene }) => {
        if (dead) return;
        const els = input.current.sections.map((id) => document.getElementById(id));
        if (els.some((el) => !el)) throw new Error("StackCanvas: a section id is missing from the page");
        scene = createStackScene({
          canvas,
          sections: els as HTMLElement[],
          projects: input.current.projects,
          stats: input.current.stats,
          tools: input.current.tools,
          jobs: document.getElementById(input.current.jobsSection),
          jobTitles: input.current.jobTitles,
          onInside: (v: boolean) => window.dispatchEvent(new CustomEvent(INSIDE_EVENT, { detail: v })),
          onProject: (i: number) => window.dispatchEvent(new CustomEvent(PROJECT_EVENT, { detail: i })),
        });
      })
      .catch((error) => {
        console.warn(error);
        if (dead) return;
        // It belongs to the hero only; it fades out before the copy below can run under it.
        const poster = Object.assign(new Image(), {
          src: "/poster.png",
          alt: "",
          style: "position:absolute;right:6vw;top:22vh;width:min(44vw,440px)",
        });
        const hide = () => (poster.style.opacity = String(Math.max(0, 1 - scrollY / (innerHeight * 0.6))));
        window.addEventListener("scroll", hide, { passive: true });
        unposter = () => window.removeEventListener("scroll", hide);
        hide();
        box.replaceChildren(poster);
      });

    return () => {
      dead = true;
      scene?.dispose();
      unposter();
    };
  }, []);

  return <div ref={host} data-stack aria-hidden className="pointer-events-none fixed inset-0 z-[1]" />;
}
