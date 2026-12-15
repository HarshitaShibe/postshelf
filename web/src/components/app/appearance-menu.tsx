"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Palette } from "lucide-react";
import { PALETTES } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { readPalette, setPalette, subscribePalette } from "./palette-picker";

/** Bottom-left sidebar button: light/dark and colour theme, in a small panel that opens upward. */
export function AppearanceMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = useSyncExternalStore(subscribePalette, readPalette, () => "classic" as const);
  const active = PALETTES.find((p) => p.id === current) ?? PALETTES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-surface-2 hover:text-fg",
          open && "bg-surface-2 text-fg",
        )}
      >
        <Palette className="h-3.5 w-3.5" aria-hidden />
        Theme
        <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ background: active.accent }} aria-hidden />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Appearance"
          className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-64 animate-pop-in rounded-xl border border-border bg-surface p-3 shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-muted">Mode</span>
            <ThemeToggle />
          </div>
          <p className="mb-2 mt-3 text-[12px] font-medium text-muted">Colour theme</p>
          <div role="radiogroup" aria-label="Colour theme" className="grid grid-cols-4 gap-1">
            {PALETTES.map((p) => {
              const on = current === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPalette(p.id)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] transition-colors",
                    on ? "border-fg/30 bg-surface-2 font-medium text-fg" : "border-transparent text-muted hover:bg-surface-2 hover:text-fg",
                  )}
                >
                  <span
                    className="relative flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-black/10"
                    style={{ background: `linear-gradient(135deg, ${p.tint} 0 45%, ${p.accent} 45%)` }}
                  >
                    {on && <Check className="h-3.5 w-3.5 text-white drop-shadow" aria-hidden />}
                  </span>
                  {p.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-faint">Saved on this device.</p>
        </div>
      )}
    </div>
  );
}
