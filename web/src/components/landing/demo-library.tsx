"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { Search, X } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import { SOURCE_BADGE, type Source } from "@/lib/source";
import { cn } from "@/lib/utils";

type DemoItem = {
  id: number;
  source: Source;
  host?: string;
  title: string;
  by: string;
  note: string;
  tags: string[];
  collection: string;
  tint: string;
};

/** Sample items for the illustrative preview. Not real posts; nothing is fetched. */
const ITEMS: DemoItem[] = [
  { id: 1, source: "linkedin", title: "Pricing lessons from our first year", by: "A founder you follow", note: "Anchor on value, not seats. Try this for the Q3 plans.", tags: ["pricing", "saas"], collection: "Growth", tint: "from-indigo-400/30 to-violet-300/20" },
  { id: 2, source: "paper", host: "arxiv.org", title: "A survey of retrieval-augmented generation", by: "Research paper", note: "Section 4 has the evaluation table I need for the thesis.", tags: ["thesis", "ml"], collection: "Thesis", tint: "from-amber-300/30 to-rose-300/20" },
  { id: 3, source: "github", title: "An open-source design system starter", by: "GitHub repository", note: "Good token structure. Borrow the spacing scale.", tags: ["design"], collection: "Side project", tint: "from-emerald-300/30 to-teal-300/20" },
  { id: 4, source: "youtube", title: "How to give feedback that actually lands", by: "Video · 14 min", note: "The 'situation, behaviour, impact' bit at 6:20.", tags: ["management"], collection: "Leadership", tint: "from-rose-300/30 to-orange-300/20" },
  { id: 5, source: "linkedin", title: "Hiring your first engineer: what I'd do differently", by: "A post from your feed", note: "Use the take-home brief template at the end.", tags: ["hiring"], collection: "Hiring", tint: "from-sky-300/30 to-indigo-300/20" },
  { id: 6, source: "article", host: "longform.blog", title: "The case for writing things down", by: "Article", note: "Quote for the team offsite deck.", tags: ["writing", "team"], collection: "Leadership", tint: "from-fuchsia-300/25 to-amber-200/20" },
];

const FILTERS: { key: "all" | Source; label: string }[] = [
  { key: "all", label: "All" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "paper", label: "Papers" },
  { key: "github", label: "GitHub" },
  { key: "youtube", label: "YouTube" },
  { key: "article", label: "Articles" },
];

const COLLECTIONS = ["Growth", "Thesis", "Hiring", "Leadership", "Side project"];

export function DemoLibrary() {
  const [filter, setFilter] = useState<"all" | Source>("all");
  const [collection, setCollection] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(1);
  const frame = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ITEMS.filter(
      (i) =>
        (filter === "all" || i.source === filter) &&
        (!collection || i.collection === collection) &&
        (!q || [i.title, i.note, i.by, i.collection, ...i.tags].join(" ").toLowerCase().includes(q)),
    );
  }, [filter, collection, query]);

  const active = shown.find((i) => i.id === open) ?? shown[0];

  // Gentle 3D tilt that follows the pointer (fine pointers only; reset on leave).
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const el = frame.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 3).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 4).toFixed(2)}deg`);
  }
  function onLeave() {
    frame.current?.style.setProperty("--rx", "0deg");
    frame.current?.style.setProperty("--ry", "0deg");
  }

  return (
    <div className="[perspective:1600px]" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div
        ref={frame}
        className="landing-tilt overflow-hidden rounded-[22px] border border-white/60 bg-surface/80 shadow-[0_40px_120px_-30px_rgb(30_27_75/0.45)] ring-1 ring-black/5 backdrop-blur-xl dark:border-white/10"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-surface-2/70 px-4 py-2.5">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="mx-auto flex h-7 w-full max-w-sm items-center justify-center rounded-md bg-surface px-3 text-[11px] text-faint shadow-sm">
            postshelf.vercel.app/dashboard
          </div>
          <span className="hidden rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent sm:inline">Try it</span>
        </div>

        <div className="grid min-h-[420px] grid-cols-1 md:grid-cols-[190px_1fr] lg:grid-cols-[190px_1fr_260px]">
          {/* Sidebar */}
          <aside className="hidden border-r border-border bg-surface-2/40 p-3 md:block">
            <p className="px-2 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Collections</p>
            <button
              type="button"
              onClick={() => setCollection(null)}
              className={cn("w-full rounded-md px-2 py-1.5 text-left text-[13px] transition-colors", !collection ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:bg-surface/70")}
            >
              Everything <span className="float-right text-faint">{ITEMS.length}</span>
            </button>
            {COLLECTIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCollection(c === collection ? null : c)}
                className={cn("mt-0.5 w-full rounded-md px-2 py-1.5 text-left text-[13px] transition-colors", collection === c ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:bg-surface/70")}
              >
                {c} <span className="float-right text-faint">{ITEMS.filter((i) => i.collection === c).length}</span>
              </button>
            ))}
          </aside>

          {/* List */}
          <div className="min-w-0 p-3 sm:p-4">
            <label className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 shadow-sm focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10">
              <Search className="h-4 w-4 text-faint" aria-hidden />
              <span className="sr-only">Search the sample library</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles, notes, tags… try “thesis”"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} className="text-faint hover:text-fg" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by source">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-all duration-200",
                    filter === f.key ? "border-fg bg-fg text-bg" : "border-border bg-surface text-muted hover:border-border-strong hover:text-fg",
                  )}
                >
                  {f.key !== "all" && <SourceIcon source={f.key} className="h-3 w-3" />}
                  {f.label}
                </button>
              ))}
            </div>

            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" aria-live="polite">
              {shown.map((i, n) => (
                <li key={i.id} className="landing-pop" style={{ animationDelay: `${n * 45}ms` }}>
                  <button
                    type="button"
                    onClick={() => setOpen(i.id)}
                    className={cn(
                      "group relative w-full overflow-hidden rounded-xl border bg-surface p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                      active?.id === i.id ? "border-accent/50 ring-4 ring-accent/10" : "border-border",
                    )}
                  >
                    <span aria-hidden className={cn("pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl transition-opacity group-hover:opacity-100", i.tint, active?.id === i.id ? "opacity-100" : "opacity-60")} />
                    <span className="relative flex items-center gap-1.5 text-[11px] text-faint">
                      <SourceIcon source={i.source} className="h-3 w-3" />
                      {i.host ?? SOURCE_BADGE[i.source]} · {i.collection}
                    </span>
                    <span className="relative mt-1.5 line-clamp-2 block text-[13.5px] font-medium leading-snug tracking-tight text-fg">{i.title}</span>
                    <span className="relative mt-2 flex flex-wrap gap-1">
                      {i.tags.map((t) => (
                        <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">#{t}</span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {shown.length === 0 && (
              <div className="mt-3 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
                Nothing matches “{query}”.{" "}
                <button type="button" className="font-medium text-fg underline-offset-4 hover:underline" onClick={() => { setQuery(""); setFilter("all"); setCollection(null); }}>
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {/* Detail */}
          <aside className="hidden border-l border-border bg-surface-2/40 p-4 lg:block">
            {active ? (
              <div key={active.id} className="landing-pop">
                <div className={cn("h-24 rounded-xl bg-gradient-to-br", active.tint)} aria-hidden />
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-faint">
                  <SourceIcon source={active.source} className="h-3 w-3" /> {active.by}
                </p>
                <p className="mt-1 text-sm font-semibold leading-snug tracking-tight">{active.title}</p>
                <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Your note</p>
                <p className="mt-1 rounded-lg border border-border bg-surface p-2.5 text-[12.5px] leading-relaxed text-muted shadow-sm">{active.note}</p>
                <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Collection</p>
                <p className="mt-1 text-[13px]">{active.collection}</p>
              </div>
            ) : (
              <p className="text-sm text-faint">Pick an item to see your note.</p>
            )}
          </aside>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-faint">An interactive preview with sample items. Search it, filter it and click a card.</p>
    </div>
  );
}
