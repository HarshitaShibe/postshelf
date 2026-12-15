"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { Link2, Pin, RotateCcw, Search, X } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import { SOURCE_BADGE, sourceOfUrl, type Source } from "@/lib/source";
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
  pinned?: boolean;
};

/** Sample items for the illustrative preview. Not real posts; nothing is fetched or stored. */
const SEED: DemoItem[] = [
  { id: 1, source: "linkedin", title: "Pricing lessons from our first year", by: "A founder you follow", note: "Anchor on value, not seats. Try this for the Q3 plans.", tags: ["pricing", "saas"], collection: "Growth", tint: "from-indigo-400/30 to-violet-300/20", pinned: true },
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

const SUGGESTIONS = ["thesis", "pricing", "hiring", "design"];
const TINTS = ["from-violet-300/30 to-sky-300/20", "from-lime-300/30 to-emerald-300/20", "from-orange-300/30 to-pink-300/20"];
const UNSORTED = "Unsorted";

/** A readable title from a URL path, since the demo never fetches the page. */
function titleFromUrl(u: URL, source: Source): string {
  if (source === "linkedin") return "A LinkedIn post you saved";
  if (source === "youtube") return "A YouTube video you saved";
  const segs = u.pathname.split("/").filter(Boolean);
  if (source === "github" && segs.length >= 2) return `${segs[0]}/${segs[1]}`;
  if (source === "github") return segs[0] ? `${segs[0]} on GitHub` : "A GitHub page you saved";
  const slug = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_+]+/g, " ")
    .trim();
  if (!slug || /^\d+(\.\d+)*v?\d*$/.test(slug)) return `A ${SOURCE_BADGE[source].toLowerCase()} from ${u.hostname.replace(/^www\./, "")}`;
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

function Highlight({ text, q }: { text: string; q: string }): ReactNode {
  if (!q) return text;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="landing-mark">{p}</mark> : p));
}

export function DemoLibrary() {
  const [items, setItems] = useState<DemoItem[]>(SEED);
  const [filter, setFilter] = useState<"all" | Source>("all");
  const [collection, setCollection] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(1);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses the demo search, like in the app (ignored while typing elsewhere).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || t?.closest("input, textarea, [contenteditable=true]")) return;
      const el = frame.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return; // only when the preview is on screen
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const collections = useMemo(() => {
    const seen = new Map<string, number>();
    for (const i of items) seen.set(i.collection, (seen.get(i.collection) ?? 0) + 1);
    return [...seen.entries()];
  }, [items]);

  const q = query.trim();
  const shown = useMemo(() => {
    const lq = q.toLowerCase();
    return items
      .filter(
        (i) =>
          (filter === "all" || i.source === filter) &&
          (!collection || i.collection === collection) &&
          (!lq || [i.title, i.note, i.by, i.collection, ...i.tags].join(" ").toLowerCase().includes(lq)),
      )
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }, [items, filter, collection, q]);

  const active = shown.find((i) => i.id === open) ?? shown[0];
  const changed = items !== SEED || filter !== "all" || collection || q;

  function addLink(e: FormEvent) {
    e.preventDefault();
    const raw = link.trim();
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      if (!u.hostname.includes(".")) throw new Error("no host");
    } catch {
      setLinkError("That doesn't look like a link. Try github.com/vercel/next.js");
      return;
    }
    const source = sourceOfUrl(u.href);
    const host = u.hostname.replace(/^www\./, "");
    const id = Date.now();
    const item: DemoItem = {
      id,
      source,
      host: source === "paper" || source === "article" ? host : undefined,
      title: titleFromUrl(u, source),
      by: `Saved just now · ${host}`,
      note: "This is where your note goes: why it's worth keeping.",
      tags: ["new"],
      collection: UNSORTED,
      tint: TINTS[id % TINTS.length],
    };
    setItems((xs) => [item, ...xs]);
    setFilter("all");
    setCollection(null);
    setQuery("");
    setOpen(id);
    setFresh(id);
    setLink("");
    setLinkError(null);
  }

  function togglePin(id: number) {
    setItems((xs) => xs.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i)));
  }

  function reset() {
    setItems(SEED);
    setFilter("all");
    setCollection(null);
    setQuery("");
    setOpen(1);
    setFresh(null);
    setLinkError(null);
  }

  // Gentle 3D tilt that follows a mouse pointer; touch and pen are left alone.
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const el = frame.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 2.5).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 3).toFixed(2)}deg`);
  }
  function onLeave() {
    frame.current?.style.setProperty("--rx", "0deg");
    frame.current?.style.setProperty("--ry", "0deg");
  }

  return (
    <div className="[perspective:1800px]" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div
        ref={frame}
        className="landing-tilt overflow-hidden rounded-[22px] border border-white/60 bg-surface/85 shadow-[0_40px_120px_-30px_rgb(30_27_75/0.45)] ring-1 ring-black/5 backdrop-blur-xl dark:border-white/10"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-surface-2/70 px-4 py-2.5">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="mx-auto hidden h-7 w-full max-w-sm items-center justify-center rounded-md bg-surface px-3 text-[11px] text-faint shadow-sm sm:flex">
            postshelf.vercel.app/dashboard
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-[10.5px] font-medium text-accent sm:ml-0">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Live demo
          </span>
        </div>

        {/* Save bar */}
        <form onSubmit={addLink} className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5 sm:px-4">
          <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10">
            <Link2 className="h-4 w-4 shrink-0 text-faint" aria-hidden />
            <span className="sr-only">Paste a link to save it in the demo</span>
            <input
              value={link}
              onChange={(e) => { setLink(e.target.value); setLinkError(null); }}
              placeholder="Paste any link to save it, e.g. youtube.com/watch?v=…"
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint"
              inputMode="url"
              autoComplete="off"
              aria-invalid={!!linkError}
              aria-describedby={linkError ? "demo-link-error" : undefined}
            />
          </label>
          <button type="submit" disabled={!link.trim()} className="h-9 shrink-0 rounded-lg bg-fg px-3.5 text-[13px] font-medium text-bg transition-[opacity,transform] hover:opacity-90 active:scale-[0.97] disabled:opacity-40">
            Save
          </button>
          {linkError && <p id="demo-link-error" role="alert" className="w-full text-xs text-danger">{linkError}</p>}
        </form>

        <div className="grid min-h-[440px] grid-cols-1 md:grid-cols-[190px_1fr] lg:grid-cols-[190px_1fr_270px]">
          {/* Sidebar */}
          <aside className="hidden border-r border-border bg-surface-2/40 p-3 md:block">
            <p className="px-2 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Collections</p>
            <SideItem active={!collection} onClick={() => setCollection(null)} label="Everything" count={items.length} />
            {collections.map(([c, n]) => (
              <SideItem key={c} active={collection === c} onClick={() => setCollection(c === collection ? null : c)} label={c} count={n} />
            ))}
            {changed && (
              <button type="button" onClick={reset} className="mt-4 inline-flex items-center gap-1.5 px-2 text-[11.5px] text-faint transition-colors hover:text-fg">
                <RotateCcw className="h-3 w-3" aria-hidden /> Reset demo
              </button>
            )}
          </aside>

          {/* List */}
          <div className="min-w-0 p-3 sm:p-4">
            <label className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 shadow-sm focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10">
              <Search className="h-4 w-4 text-faint" aria-hidden />
              <span className="sr-only">Search the sample library</span>
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                placeholder="Search titles, notes and tags"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} className="text-faint hover:text-fg" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="hidden rounded border border-border bg-surface-2 px-1.5 font-mono text-[10px] text-faint sm:inline">/</kbd>
              )}
            </label>

            {!q && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-faint">
                Try
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => setQuery(s)} className="rounded-md border border-dashed border-border px-1.5 py-0.5 text-muted transition-colors hover:border-border-strong hover:text-fg">
                    {s}
                  </button>
                ))}
              </p>
            )}

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by source">
              {FILTERS.map((f) => {
                const n = f.key === "all" ? items.length : items.filter((i) => i.source === f.key).length;
                return (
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
                    <span className={cn("tabular-nums", filter === f.key ? "text-bg/60" : "text-faint")}>{n}</span>
                  </button>
                );
              })}
            </div>

            <p className="sr-only" aria-live="polite">{shown.length} items shown</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {shown.slice(0, 8).map((i, n) => (
                <li key={i.id} className={i.id === fresh ? "landing-flash rounded-xl" : "landing-pop"} style={{ animationDelay: i.id === fresh ? undefined : `${n * 40}ms` }}>
                  <div
                    className={cn(
                      "group relative h-full overflow-hidden rounded-xl border bg-surface p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                      active?.id === i.id ? "border-accent/50 ring-4 ring-accent/10" : "border-border",
                    )}
                  >
                    <span aria-hidden className={cn("pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl transition-opacity group-hover:opacity-100", i.tint, active?.id === i.id ? "opacity-100" : "opacity-60")} />
                    <button type="button" onClick={() => setOpen(i.id)} className="absolute inset-0 z-0 rounded-xl" aria-label={`Open ${i.title}`} />
                    <span className="pointer-events-none relative flex items-center gap-1.5 pr-7 text-[11px] text-faint">
                      <SourceIcon source={i.source} className="h-3 w-3" />
                      <span className="truncate">{i.host ?? SOURCE_BADGE[i.source]} · {i.collection}</span>
                    </span>
                    <span className="pointer-events-none relative mt-1.5 line-clamp-2 block text-[13.5px] font-medium leading-snug tracking-tight text-fg">
                      <Highlight text={i.title} q={q} />
                    </span>
                    <span className="pointer-events-none relative mt-2 flex flex-wrap gap-1">
                      {i.tags.map((t) => (
                        <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">#<Highlight text={t} q={q} /></span>
                      ))}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePin(i.id)}
                      aria-pressed={!!i.pinned}
                      aria-label={i.pinned ? "Unpin" : "Pin to top"}
                      className={cn(
                        "absolute right-2 top-2 z-10 rounded-md p-1 transition-all",
                        i.pinned ? "text-accent" : "text-faint opacity-0 hover:text-fg group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100",
                      )}
                    >
                      <Pin className={cn("h-3.5 w-3.5", i.pinned && "fill-current")} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {shown.length === 0 && (
              <div className="mt-3 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
                Nothing matches “{q}”.{" "}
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
                <div className={cn("relative h-24 overflow-hidden rounded-xl bg-gradient-to-br", active.tint)} aria-hidden>
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-surface/80 px-1.5 py-0.5 text-[10px] text-muted backdrop-blur">
                    <SourceIcon source={active.source} className="h-3 w-3" /> {SOURCE_BADGE[active.source]}
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-faint">{active.by}</p>
                <p className="mt-1 text-sm font-semibold leading-snug tracking-tight"><Highlight text={active.title} q={q} /></p>
                <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Your note</p>
                <p className="mt-1 rounded-lg border border-border bg-surface p-2.5 text-[12.5px] leading-relaxed text-muted shadow-sm"><Highlight text={active.note} q={q} /></p>
                <div className="mt-4 flex items-center justify-between text-[12px]">
                  <span className="text-faint">Collection</span>
                  <span className="font-medium">{active.collection}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-faint">Pick an item to see your note.</p>
            )}
          </aside>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-faint">
        A working preview with sample items. Paste a link, search, filter or pin. Nothing here is saved.
      </p>
    </div>
  );
}

function SideItem({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("mt-0.5 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition-colors", active ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:bg-surface/70")}
    >
      <span className="truncate">{label}</span>
      <span className="tabular-nums text-faint">{count}</span>
    </button>
  );
}
