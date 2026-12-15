"use client";

import { useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { PALETTES, PALETTE_KEY, isPalette, type PaletteId } from "@/lib/palettes";
import { cn } from "@/lib/utils";

const listeners = new Set<() => void>();
export function subscribePalette(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function readPalette(): PaletteId {
  const v = document.documentElement.getAttribute("data-palette");
  return isPalette(v) ? v : "classic";
}

export function setPalette(id: PaletteId) {
  const root = document.documentElement;
  if (id === "classic") root.removeAttribute("data-palette");
  else root.setAttribute("data-palette", id);
  try {
    localStorage.setItem(PALETTE_KEY, id);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  listeners.forEach((l) => l());
}

/** Swatches for the app's colour themes. Saved on this device. */
export function PalettePicker({ className }: { className?: string }) {
  const current = useSyncExternalStore(subscribePalette, readPalette, () => "classic" as PaletteId);
  return (
    <div role="radiogroup" aria-label="Colour theme" className={cn("grid grid-cols-4 gap-2 sm:grid-cols-7", className)}>
      {PALETTES.map((p) => {
        const active = current === p.id;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPalette(p.id)}
            className={cn(
              "group flex flex-col items-center gap-2 rounded-xl border p-2.5 text-xs transition-all hover:-translate-y-0.5",
              active ? "border-fg/40 bg-surface shadow-sm ring-2 ring-[var(--ring)]" : "border-border bg-surface hover:border-border-strong",
            )}
          >
            <span className="relative flex h-10 w-full overflow-hidden rounded-lg border border-black/5" style={{ background: p.tint }}>
              <span className="absolute bottom-1.5 left-1.5 h-2 w-8 rounded-full" style={{ background: p.accent }} />
              <span className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full" style={{ background: p.accent, opacity: 0.25 }} />
              {active && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Check className="h-4 w-4" style={{ color: p.accent }} aria-hidden />
                </span>
              )}
            </span>
            <span className={cn(active ? "font-medium text-fg" : "text-muted")}>{p.label}</span>
          </button>
        );
      })}
    </div>
  );
}
