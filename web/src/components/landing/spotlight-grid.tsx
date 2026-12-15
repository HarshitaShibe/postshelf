"use client";

import type { PointerEvent, ReactNode } from "react";

/** A grid whose cards glow softly under the pointer (CSS vars; no re-renders). */
export function SpotlightGrid({ children, className }: { children: ReactNode; className?: string }) {
  function onMove(e: PointerEvent<HTMLDivElement>) {
    for (const card of e.currentTarget.querySelectorAll<HTMLElement>("[data-spot]")) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
  }
  return (
    <div className={className} onPointerMove={onMove}>
      {children}
    </div>
  );
}
