"use client";

import { useEffect, type CSSProperties } from "react";

const TONES = ["cream", "green", "gold", "red"]; // over ink; ends on red, the hero's world

/**
 * The opening: the five colour worlds rise one over another, curved tops
 * flattening as they land, a percentage counts to 100, the name pops up, and
 * the whole lot lifts away to show the hero. All CSS (globals.css, #splash);
 * this only marks it seen. Once a session (layout.tsx adds .no-splash before
 * paint when already seen); never with reduced motion.
 */
export function Splash() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("no-splash")) return;
    try {
      sessionStorage.setItem("splash", "1");
    } catch {}
    // After it has lifted: hides it for later visits to home in this session.
    const t = setTimeout(() => root.classList.add("no-splash"), 2900);
    return () => clearTimeout(t);
  }, []);

  return (
    <div id="splash" aria-hidden>
      {TONES.map((t, i) => (
        <i key={t} style={{ "--i": i, background: `var(--${t})` } as CSSProperties} />
      ))}
      <span className="splash-count" />
      <p className="splash-name">
        {[..."Syafik Barda"].map((c, i) => (
          <b key={i} style={{ "--i": i } as CSSProperties}>
            {c === " " ? " " : c}
          </b>
        ))}
      </p>
    </div>
  );
}
