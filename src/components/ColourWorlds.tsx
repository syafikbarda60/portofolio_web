"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { INSIDE_EVENT, PROJECT_EVENT, ride, type Tone } from "@/components/stack/StackCanvas";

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
 * The back layer (z 0): one flat colour world per screen and the giant words.
 * The 3D passes in front of them and <main> (z 2) holds everything people
 * read. Each world takes the height of its block in <main> (data-world, in
 * the same order), so colour and text never drift apart. The last world runs
 * to the end of the page, under the footer.
 */
export function ColourWorlds({ projects }: { projects: { id: string; title: string }[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<number>).detail);
    window.addEventListener(PROJECT_EVENT, on);
    return () => window.removeEventListener(PROJECT_EVENT, on);
  }, []);
  const p = projects[active] ?? projects[0];
  const [name, tone] = ride(p.id, p.title, active);

  // h: the starting height, matching the block in <main> before any JS runs.
  // p: the colour seen above its curved top (default: the world before).
  const worlds: { tone: Tone; h?: string; p?: Tone; style?: CSSProperties; body: ReactNode }[] = [
    {
      tone: "red",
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
    {
      tone: "ink",
      h: "250vh",
      style: { overflow: "visible" },
      body: (
        <div aria-hidden className="big say sticky top-[11vh]">
          It started
          <br />
          with cables,
          <br />
          not code.
        </div>
      ),
    },
    { tone: "gold", body: <Big n={9}>Interface</Big> },
    { tone: "green", body: <Big n={3}>API</Big> },
    { tone: "red", body: <Big n={8}>Services</Big> },
    { tone: "cream", body: <Big n={4}>Data</Big> },
    { tone: "ink", body: <Big n={7}>Clients</Big> },
    {
      tone,
      h: "900vh",
      style: { overflow: "visible" },
      body: (
        <div aria-hidden key={name} className="big pop sticky top-[11vh]" style={{ "--n": Math.max(name.length, 5.4) } as CSSProperties}>
          <Pop text={name} />
        </div>
      ),
    },
    { tone: "cream", h: "760vh", body: null }, // the flight (Experience)
    // The two jobs (#roles): the scene fills the screen, so flat blocks under it.
    { tone: "ink", h: "600vh", p: "ink", style: { borderRadius: 0 }, body: null },
    { tone: "gold", p: "gold", style: { borderRadius: 0 }, body: null },
    { tone: "gold", p: "gold", body: null }, // leadership, where the last dive lands
    { tone: "red", body: <Big n={9.4}>Your move.</Big> },
  ];

  useEffect(() => {
    const back = document.getElementById("back")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const els = [...back.children] as HTMLElement[];
    const letters = [...back.querySelectorAll<HTMLElement>(".hero-name i")];

    // Each world as tall as its block in <main>, except the last, which fills.
    const size = () => {
      const blocks = document.querySelectorAll<HTMLElement>("main [data-world]");
      els.slice(0, -1).forEach((w, i) => {
        if (blocks[i]) w.style.height = `${blocks[i].offsetHeight}px`;
      });
    };
    const sizer = new ResizeObserver(size);
    document.querySelectorAll("main [data-world]").forEach((b) => sizer.observe(b));
    size();

    // Ported from the prototype's paint(): curved tops flatten as a world
    // arrives, the header takes the colours of the world under it, the hero
    // letters fly apart, and a few blocks fade in or out.
    const header = document.querySelector("header");
    const $ = (id: string) => document.getElementById(id);
    // Same test as the scene's phone layout (stack-scene.js, measure).
    const phone = () => innerWidth < 760 || innerWidth / innerHeight < 0.85;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    // z: how far the block zooms out of the screen as it fades.
    const fade = (el: HTMLElement | null, k: number, z = 0) => {
      if (!el) return;
      el.style.opacity = String(clamp(k));
      if (z && !still.matches) el.style.scale = String(1 - z * (1 - clamp(k)));
    };
    // Every block, every frame (a nav jump must not leave a stale value), but
    // only written when it changes.
    const set = (el: HTMLElement, name: string, v: number) => {
      const s = clamp(v).toFixed(3);
      if (el.style.getPropertyValue(name) !== s) el.style.setProperty(name, s);
    };
    // --x: 0 while the block fills the screen, 1 once its bottom reaches the top.
    const leave = (el: HTMLElement, bottom: number, vh: number) => set(el, "--x", 1 - bottom / vh);
    const paint = () => {
      const vh = innerHeight;
      let top = els[0];
      for (const w of els) {
        const { top: y, bottom } = w.getBoundingClientRect();
        if (y < 36) top = w;
        set(w, "--k", y / vh);
        leave(w, bottom, vh);
      }
      document.querySelectorAll<HTMLElement>("main .ride").forEach((r) => leave(r, r.getBoundingClientRect().bottom, vh));
      // Progress through a tall section: 0 when its top reaches the top, 1 at its end.
      const prog = (el: HTMLElement | null) => (el ? -el.getBoundingClientRect().top / (el.offsetHeight - vh) : 0);
      const fp = prog($("experience")), rp = prog($("roles"));
      // Inside the container the 3D scene is the screen: ink room, green farm, then the gold lamp.
      if (header) header.dataset.world = inside ? (rp > 0.965 ? "gold" : rp > 0.5 ? "green" : "ink") : top.dataset.world;
      // Captions, each shown over its own stretch of the section ([from, to], from the kit's prototype).
      const show = (box: string, spans: number[][], edge: number, rise = 0) =>
        document.querySelectorAll<HTMLElement>(`[${box}] [data-cap]`).forEach((c, i) => {
          const [a, b] = spans[i], k = box === "data-flight" ? fp : rp, o = Math.max(0, Math.min(1, (k - a) / edge, (b - k) / edge));
          c.style.opacity = String(o);
          if (rise) c.style.translate = `0 ${(1 - o) * rise}px`;
        });
      show("data-flight", [[-0.1, 0.13], [0, 0.14], [0.25, 0.41], [0.5, 0.63], [0.7, 0.84]], 0.03);
      show("data-jobs", [[0.045, 0.225], [0.235, 0.455], [0.585, 0.725], [0.735, 0.915]], 0.015, 30);
      if (!still.matches && scrollY < vh)
        letters.forEach((l, i) => {
          l.style.translate = `${((i % 3) - 1) * scrollY * 0.16}px ${-((i * 5) % 7) * scrollY * 0.07}px`;
          l.style.rotate = `${(i % 2 ? 1 : -1) * scrollY * 0.035}deg`;
        });
      const about = $("about"), work = $("projects"), contact = $("contact");
      if (about) fade($("story"), 1 - about.getBoundingClientRect().top / (vh * 0.3), 0.15);
      if (work) fade($("now"), (work.getBoundingClientRect().bottom / vh - 0.75) / 0.25, 0.12);
      // Phones: once the reader scrolls on into the contact form, the scene
      // steps away so the form never runs under the tower.
      if (contact) fade(document.querySelector("[data-stack]"), phone() ? 1 + contact.getBoundingClientRect().top / (vh * 0.25) : 1);
      document.querySelectorAll<HTMLElement>("[data-phone-fade]").forEach((s) => {
        s.style.opacity = phone() ? String(Math.max(0, Math.min(1, 1 + s.getBoundingClientRect().top / (vh * 0.3)))) : "";
      });
    };
    let inside = false;
    const onInside = (e: Event) => {
      inside = (e as CustomEvent<boolean>).detail;
      paint();
    };
    addEventListener(INSIDE_EVENT, onInside);
    addEventListener("scroll", paint, { passive: true });
    addEventListener("resize", paint);
    paint();
    return () => {
      sizer.disconnect();
      removeEventListener("scroll", paint);
      removeEventListener(INSIDE_EVENT, onInside);
      removeEventListener("resize", paint);
      if (header) delete header.dataset.world;
    };
  }, []);

  return (
    <div id="back">
      {worlds.map((w, i) => (
        <div
          key={i}
          data-world={w.tone}
          className="world"
          style={{ height: w.h, "--p": i ? `var(--${w.p ?? worlds[i - 1].tone})` : undefined, "--t": i % 2 ? "3deg" : "-3deg" } as CSSProperties}
        >
          <div style={w.style}>{w.body}</div>
        </div>
      ))}
    </div>
  );
}
