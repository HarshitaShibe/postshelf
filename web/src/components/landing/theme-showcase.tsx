"use client";

import { useState } from "react";
import { Archive, Hash, Inbox, LayoutGrid, Library, Moon, Plus, Search, Star, Sun } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import { PALETTES, type PaletteId } from "@/lib/palettes";
import { cn } from "@/lib/utils";

const NAV = [
  { icon: LayoutGrid, label: "Overview" },
  { icon: Inbox, label: "Inbox", count: 3 },
  { icon: Library, label: "Library", active: true },
  { icon: Star, label: "Favorites" },
  { icon: Archive, label: "Archive" },
  { icon: Hash, label: "Tags" },
];

const CARDS = [
  { s: "linkedin" as const, t: "Pricing lessons from our first year", tag: "pricing", c: "Growth" },
  { s: "paper" as const, t: "A survey of retrieval-augmented generation", tag: "thesis", c: "Thesis" },
  { s: "youtube" as const, t: "How to give feedback that actually lands", tag: "management", c: "Leadership" },
  { s: "github" as const, t: "An open-source design system starter", tag: "design", c: "Side project" },
];

/** Recolours a miniature of the app with each theme, light or dark. Scoped to this block. */
export function ThemeShowcase() {
  const [palette, setPalette] = useState<PaletteId>("ocean");
  const [dark, setDark] = useState(false);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
      <div>
        <p className="text-sm font-medium text-accent">Themes</p>
        <h2 className="landing-display mt-3 text-balance text-[32px] font-semibold leading-[1.1] sm:text-[44px]">Make your library feel like yours.</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">Six colour themes, each in light and dark. Pick one in Settings and the whole app follows. Try them here.</p>

        <div role="radiogroup" aria-label="Preview a colour theme" className="mt-8 flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={palette === p.id}
              onClick={() => setPalette(p.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-[13px] transition-all",
                palette === p.id ? "border-fg bg-fg text-bg shadow-sm" : "border-border bg-surface text-muted hover:border-border-strong hover:text-fg",
              )}
            >
              <span className="h-5 w-5 rounded-full ring-2 ring-white/70" style={{ background: `linear-gradient(135deg, ${p.tint} 0 45%, ${p.accent} 45%)` }} aria-hidden />
              {p.label}
            </button>
          ))}
        </div>

        <div role="radiogroup" aria-label="Preview mode" className="mt-4 inline-flex rounded-full border border-border bg-surface p-1">
          {[
            { v: false, icon: Sun, label: "Light" },
            { v: true, icon: Moon, label: "Dark" },
          ].map(({ v, icon: Icon, label }) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={dark === v}
              onClick={() => setDark(v)}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-colors", dark === v ? "bg-fg text-bg" : "text-muted hover:text-fg")}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scoped theme: the wrapper carries its own palette and mode. */}
      <div
        data-palette={palette === "classic" ? undefined : palette}
        className={cn(dark ? "dark" : "light-scope", "overflow-hidden rounded-[24px] border border-border bg-bg text-fg shadow-[0_30px_80px_-30px_rgb(30_27_75/0.35)] transition-colors duration-500")}
        aria-hidden
      >
        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[180px_1fr]">
          <aside className="border-r border-border bg-surface p-3 transition-colors duration-500">
            <div className="mb-4 flex items-center gap-2 px-1">
              <span className="h-5 w-5 rounded-md bg-[linear-gradient(135deg,#52525b,#18181b_58%,#09090b)]" />
              <span className="text-[13px] font-semibold tracking-tight">Postshelf</span>
            </div>
            {NAV.map(({ icon: Icon, label, active, count }) => (
              <div
                key={label}
                className={cn("mb-0.5 flex h-7 items-center gap-2 rounded-md px-2 text-[12px] transition-colors duration-500", active ? "bg-accent-soft font-medium text-fg" : "text-muted")}
              >
                <Icon className={cn("h-3.5 w-3.5", active ? "text-accent" : "text-faint")} />
                <span className="truncate">{label}</span>
                {count && <span className="ml-auto rounded-full bg-accent px-1.5 text-[10px] font-medium text-accent-fg">{count}</span>}
              </div>
            ))}
            <p className="mb-1 mt-4 px-2 text-[10px] font-medium uppercase tracking-wider text-faint">Collections</p>
            {["Growth", "Thesis", "Leadership"].map((c, i) => (
              <div key={c} className="flex h-7 items-center gap-2 px-2 text-[12px] text-muted">
                <span className="h-2 w-2 rounded-full bg-accent" style={{ opacity: 1 - i * 0.3 }} />
                {c}
              </div>
            ))}
          </aside>

          <div className="min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-semibold tracking-tight">Library</p>
              <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-accent px-2.5 text-[11.5px] font-medium text-accent-fg transition-colors duration-500">
                <Plus className="h-3.5 w-3.5" /> Save link
              </span>
            </div>
            <div className="mt-3 flex h-8 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-faint transition-colors duration-500">
              <Search className="h-3.5 w-3.5" /> Search your library
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {CARDS.map((c, i) => (
                <div
                  key={c.t}
                  className={cn("rounded-xl border bg-surface p-3 transition-colors duration-500", i === 0 ? "border-accent/50 ring-2 ring-[var(--ring)]" : "border-border")}
                >
                  <p className="flex items-center gap-1.5 text-[10.5px] text-faint">
                    <SourceIcon source={c.s} className="h-3 w-3" /> {c.c}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[12.5px] font-medium leading-snug">{c.t}</p>
                  <span className="mt-2 inline-block rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">#{c.tag}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
