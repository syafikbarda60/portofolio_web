"use client";

import { useEffect, useRef } from "react";

/** Fired on window with the index of the project in front (detail: number). */
export const PROJECT_EVENT = "stack:project";
/** Fired on window as the projects turn (detail: number). 2.3: project 2 is leaving, project 3 is 30% in. */
export const TURN_EVENT = "stack:turn";

type Props = {
  sections: string[];
  /** At most 11, as used in /work/[slug], with the domain that colours them in the field. */
  projects: { slug: string; domain?: "web" | "iot" | "app"; title?: string; dark?: boolean }[];
  /** The four numbers of the flight: projects, tools, domains, roles. */
  stats: [string, string, string, string];
  /** Names on the wall of tools. */
  tools: string[];
  /** Id of the two-jobs section (margin-top -100vh). */
  jobsSection: string;
  /** Painted on the container wall and on the factory. */
  jobTitles: [string, string];
  /** Id of the "outside the job" section (margin-top -100vh). */
  crewSection: string;
  /** years: the three large years, one per club. */
  crewOptions: { years: [string, string, string] };
  /** The hero name as 3D letters. */
  name: string;
  /** Height of the header in px: scenes are framed below it. */
  inset: number;
};

export { ride, type Tone } from "./ride";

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
    let scene: { dispose(): void; setVisitor(name: string): void } | undefined;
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
          crew: document.getElementById(input.current.crewSection),
          crewOptions: input.current.crewOptions,
          name: input.current.name,
          inset: input.current.inset,
          route: true,
          finale: true,
          onTurn: (v: number) => window.dispatchEvent(new CustomEvent(TURN_EVENT, { detail: v })),
          onProject: (i: number) => window.dispatchEvent(new CustomEvent(PROJECT_EVENT, { detail: i })),
        });
        // ponytail: no name field on this site, so every parcel reads "You". Add a field and call send(name) if wanted.
        scene.setVisitor("You");
        document.documentElement.classList.add("gl"); // the 3D name stands in for the HTML one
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
        // The scene drives the work section; without it the scroll picks the project (its first screen is the entrance).
        const work = document.getElementById("projects"), n = input.current.projects.length;
        let last = -1;
        const hide = () => {
          poster.style.opacity = String(Math.max(0, 1 - scrollY / (innerHeight * 0.6)));
          if (!work) return;
          const p = -work.getBoundingClientRect().top / (work.offsetHeight - innerHeight);
          const i = Math.max(0, Math.min(n - 1, Math.round(((p * 10 - 1) / 9) * (n - 1))));
          if (i === last) return;
          last = i;
          window.dispatchEvent(new CustomEvent(PROJECT_EVENT, { detail: i }));
          window.dispatchEvent(new CustomEvent(TURN_EVENT, { detail: i }));
        };
        window.addEventListener("scroll", hide, { passive: true });
        unposter = () => window.removeEventListener("scroll", hide);
        hide();
        box.replaceChildren(poster);
      });

    return () => {
      dead = true;
      scene?.dispose();
      document.documentElement.classList.remove("gl");
      unposter();
    };
  }, []);

  return <div ref={host} data-stack aria-hidden className="pointer-events-none fixed inset-0 z-[1]" />;
}
