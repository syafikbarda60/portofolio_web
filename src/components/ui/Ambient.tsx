"use client";

import React from "react";
import Noise from "@/components/reactbits/Noise";

/**
 * Page ground: two slow, soft lights plus film grain.
 *
 * Fixed and pointer-events-none so the grain never repaints inside a
 * scrolling container, which is what kills frame rate on mobile.
 */
export function Ambient({ flat = false }: { flat?: boolean }) {
  // flat: grain only, over the home page's colour worlds (no ground, no lights).
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {!flat && <div className="absolute inset-0 bg-bg" />}

      {/* Two wide, soft lights drifting very slowly, one warm: the page has
          depth without a ruled grid behind it. Transform-only animation. */}
      {!flat && <div className="ambient-light ambient-light-a" />}
      {!flat && <div className="ambient-light ambient-light-b" />}

      {/* Static grain, no blend mode: either one alone forces a full-viewport
          repaint on every scrolled frame. */}
      <div className="absolute inset-0 opacity-40">
        <Noise patternRefreshInterval={0} patternAlpha={10} />
      </div>
    </div>
  );
}
