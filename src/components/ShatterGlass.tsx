"use client";

import React, { useRef } from "react";
import dynamic from "next/dynamic";
import { StoryMark } from "@/components/three/StoryField";

const GlassShards = dynamic(() => import("@/components/three/GlassShards").then((m) => m.GlassShards), {
  ssr: false,
});

/**
 * The band between the About statement and the figures: shards of glass
 * falling through a pinned, full-bleed stage (see three/GlassShards). The
 * canvas is transparent, so the stage has no edge of its own: shards rain in
 * while the statement leaves, and the figures rise over the last of them.
 */
const FEATHER = "linear-gradient(to bottom, transparent 0%, #000 22%, #000 80%, transparent 100%)";

export function ShatterGlass({ images }: { images: string[] }) {
  const section = useRef<HTMLElement>(null);
  return (
    <section ref={section} aria-hidden className="relative" style={{ height: "400vh" }}>
      {/* The narrator cloud rests (dust is invisible) while the glass falls. */}
      <StoryMark shape="dust" at="100%" />
      {/* Feathered top and bottom: the stage has no edge, so shards come out
          of the dark above and sink into it below. */}
      <div
        className="sticky top-0 h-[100dvh] w-full overflow-hidden lg:-ml-52 lg:w-[calc(100%+13rem)]"
        style={{ maskImage: FEATHER, WebkitMaskImage: FEATHER }}
      >
        <div className="rail-fade absolute inset-0">
          <GlassShards images={images} section={section} />
        </div>
      </div>
    </section>
  );
}
