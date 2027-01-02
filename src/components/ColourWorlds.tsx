"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { TURN_EVENT, ride, type Tone } from "@/components/stack/StackCanvas";

/** Letters that pop up one after another (CSS); a new key replays them. */
function Pop({ text }: { text: string }) {
  return [...text].map((c, i) => (
    <i key={i} style={{ "--i": i } as CSSProperties}>
      {c}
    </i>
  ));
}

const Big = ({ n, children }: { n: number; children: ReactNode }) => (
  <div aria-hidden className="big" style={{ "--n": n } as CSSProperties}>
    {children}
  </div>
);

/**
 * The back layer (z 0): the colour worlds and the giant words, in the heights
 * of the 3D kit's WHOLE-PAGE.md (its sections overlap by 100vh, so these are
 * fixed, not measured). The scene covers most of it; it is what shows
 * without WebGL. The last world runs to the end of the page, under the footer.
 * paint() also fades every caption in <main> over its stretch of the scroll.
 */
export function ColourWorlds({ projects }: { projects: { id: string; title: string }[] }) {
  const tones = projects.map((p, i) => ride(p.id, p.title, i)[1]);

  // flat: continues the scene above it, so no curved top and no fly-in.
  // mirror: takes the live height of that text section in <main> (set in the effect).
  const worlds: { tone: Tone; h: string; flat?: boolean; mirror?: string; style?: CSSProperties; body?: ReactNode }[] = [
    {
      tone: "red",
      h: "100vh",
      body: (
        <h1 aria-label="Syafik Barda" className="hero-name">
          <span aria-hidden>
            <Pop text="Syafik" />
          </span>
          <span aria-hidden>
            <Pop text="Barda" />
          </span>
        </h1>
      ),
    },
    { tone: "cream", h: "100vh", flat: true, mirror: "intro" }, // About me, in text
    {
      tone: "ink",
      h: "330vh",
      style: { overflow: "visible" },
      body: (
        <div id="say" aria-hidden className="big say sticky top-[11vh]">
          It started
          <br />
          with cables,
          <br />
          not code.
        </div>
      ),
    },
    // Under the trip through the system (Capabilities).
    { tone: "gold", h: "104vh", body: <Big n={9}>Interface</Big> },
    { tone: "green", h: "104vh", body: <Big n={3}>API</Big> },
    { tone: "red", h: "104vh", body: <Big n={8}>Services</Big> },
    { tone: "cream", h: "104vh", body: <Big n={4}>Data</Big> },
    { tone: "ink", h: "104vh", body: <Big n={7}>Clients</Big> },
    // Work: the next project's colour opens as a circle behind the object (TURN_EVENT).
    { tone: tones[0], h: "1000vh", style: { overflow: "visible", padding: 0, borderRadius: 0 }, body: <div id="wipe" className="sticky top-0 h-screen" /> },
    { tone: "ink", h: "100vh", flat: true, mirror: "index" }, // every project, in text
    { tone: "cream", h: "620vh" }, // the flight
    { tone: "ink", h: "520vh", flat: true }, // the two jobs
    { tone: "gold", h: "100vh", flat: true },
    { tone: "gold", h: "500vh", flat: true }, // outside the job
    { tone: "red", h: "100vh", flat: true },
    { tone: "red", h: "240vh" }, // contact
  ];

  useEffect(() => {
    const back = document.getElementById("back")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const els = [...back.children] as HTMLElement[];
    const letters = [...back.querySelectorAll<HTMLElement>(".hero-name i")];
    const $ = (id: string) => document.getElementById(id);
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    // Every block, every frame (a nav jump must not leave a stale value), but
    // only written when it changes.
    const set = (el: HTMLElement, name: string, v: number) => {
      const s = clamp(v).toFixed(3);
      if (el.style.getPropertyValue(name) !== s) el.style.setProperty(name, s);
    };
    // --x: 0 while the block fills the screen, 1 once its bottom reaches the top.
    const leave = (el: HTMLElement, bottom: number, vh: number) => set(el, "--x", 1 - bottom / vh);
    // Progress through a tall section: 0 when its top reaches the top, 1 at its end.
    const prog = (el: HTMLElement | null) => (el ? -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight) : 0);
    const see = (el: HTMLElement, o: number) => {
      el.style.opacity = String(o);
      el.style.visibility = o ? "visible" : "hidden"; // only the caption on screen takes focus
    };
    // Captions, each over its own [from, to] of its section (timings from the kit's prototype).
    const show = (box: string, p: number, spans: number[][], edge: number, rise = 30) =>
      document.querySelectorAll<HTMLElement>(`[data-${box}] [data-cap]`).forEach((c, i) => {
        const [a, b] = spans[i], o = clamp(Math.min((p - a) / edge, (b - p) / edge));
        see(c, o);
        if (rise) c.style.translate = `0 ${(1 - o) * rise}px`;
      });
    const ROUTE = [0, 1, 2, 3, 4].map((i) => [i * 0.2 + 0.045, i * 0.2 + 0.168]);
    const CREW = [[0.004, 0.046], [0.085, 0.165], [0.172, 0.248], [0.256, 0.335], [0.425, 0.503], [0.512, 0.6], [0.68, 0.782], [0.79, 0.895]];

    const paint = () => {
      const vh = innerHeight;
      for (const w of els) {
        const { top: y, bottom } = w.getBoundingClientRect();
        set(w, "--k", y / vh);
        leave(w, bottom, vh);
      }
      document.querySelectorAll<HTMLElement>("main .ride").forEach((r) => leave(r, r.getBoundingClientRect().bottom, vh));
      show("route", prog($("focus")), ROUTE, 0.008);
      show("flight", prog($("experience")), [[-0.1, 0.13], [0, 0.14], [0.25, 0.41], [0.5, 0.63], [0.7, 0.84]], 0.03, 0);
      show("jobs", prog($("roles")), [[0.045, 0.225], [0.235, 0.455], [0.585, 0.725], [0.735, 0.915]], 0.015);
      show("crew", prog($("leadership")), CREW, 0.012);
      if (!still.matches && scrollY < vh && !document.documentElement.classList.contains("gl"))
        letters.forEach((l, i) => {
          l.style.translate = `${((i % 3) - 1) * scrollY * 0.16}px ${-((i * 5) % 7) * scrollY * 0.07}px`;
          l.style.rotate = `${(i % 2 ? 1 : -1) * scrollY * 0.035}deg`;
        });
      const about = $("about"), work = $("projects"), story = $("story"), say = $("say"), now = $("now");
      if (about && story) {
        const pa = prog(about);
        see(story, clamp(Math.min(1 - about.getBoundingClientRect().top / (vh * 0.3), (0.84 - pa) / 0.04)));
        if (say) say.style.opacity = String(clamp((0.88 - pa) / 0.05));
      }
      if (work && now) {
        const r = work.getBoundingClientRect();
        see(now, clamp(Math.min((r.bottom / vh - 0.75) / 0.25, (-r.top / vh - 0.7) / 0.2)));
      }
      document.querySelectorAll<HTMLElement>("[data-phone-fade]").forEach((s) => {
        s.style.opacity = innerWidth < 760 ? String(clamp(1 + s.getBoundingClientRect().top / (vh * 0.3))) : "";
      });
    };

    // Work: the world takes the colour of the project in front, and the next one opens as a circle.
    const world = $("wipe")?.parentElement, wipe = $("wipe");
    const turn = (e: Event) => {
      const f = (e as CustomEvent<number>).detail, i = Math.floor(f), k = f - i;
      if (!world || !wipe) return;
      world.style.background = `var(--${tones[i] ?? tones[0]})`;
      wipe.style.background = `var(--${tones[i + 1] ?? tones[i] ?? tones[0]})`;
      wipe.style.clipPath = `circle(${(k ** 1.4 * 120).toFixed(1)}vmax at 50% 48%)`;
    };
    // The text sections are as tall as their copy, so their blocks follow them.
    const fit = new ResizeObserver(() =>
      back.querySelectorAll<HTMLElement>("[data-mirror]").forEach((w) => {
        w.style.height = `${$(w.dataset.mirror!)?.offsetHeight ?? 0}px`;
      }),
    );
    back.querySelectorAll<HTMLElement>("[data-mirror]").forEach((w) => {
      const el = $(w.dataset.mirror!);
      if (el) fit.observe(el);
    });
    addEventListener(TURN_EVENT, turn);
    addEventListener("scroll", paint, { passive: true });
    addEventListener("resize", paint);
    paint();
    return () => {
      fit.disconnect();
      removeEventListener(TURN_EVENT, turn);
      removeEventListener("scroll", paint);
      removeEventListener("resize", paint);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div id="back">
      {worlds.map((w, i) => (
        <div
          key={i}
          data-world={w.tone}
          data-mirror={w.mirror}
          className={w.flat ? "world flat" : "world"}
          style={{ height: w.h, "--p": i ? `var(--${w.flat ? w.tone : worlds[i - 1].tone})` : undefined, "--t": i % 2 ? "3deg" : "-3deg" } as CSSProperties}
        >
          <div style={w.style}>{w.body}</div>
        </div>
      ))}
    </div>
  );
}
