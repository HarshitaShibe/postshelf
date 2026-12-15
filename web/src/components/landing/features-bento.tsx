import { Download, FolderOpen, Layers, Pin, Search, StickyNote, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { SourceIcon } from "@/components/app/source-badge";
import { SpotlightGrid } from "@/components/landing/spotlight-grid";
import { cn } from "@/lib/utils";

/* Six features on a 6-column grid: rows of 4+2, 2+4 and 3+3, each with a small visual. */

function Card({ icon: Icon, title, body, className, children }: { icon: typeof Search; title: string; body: string; className?: string; children: ReactNode }) {
  return (
    <div data-spot className={cn("landing-reveal landing-spot group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:p-7", className)}>
      <div className="relative flex-1">{children}</div>
      <div className="relative mt-6">
        <p className="flex items-center gap-2 text-ui font-medium text-muted">
          <Icon className="h-4 w-4 text-fg" strokeWidth={1.75} aria-hidden /> {title}
        </p>
        <p className="mt-1.5 text-reading text-fg">{body}</p>
      </div>
    </div>
  );
}

function SearchVisual() {
  return (
    <div aria-hidden className="rounded-2xl border border-border bg-bg/60 p-3">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm shadow-sm">
        <Search className="h-4 w-4 text-faint" />
        q3 plans
        <span className="landing-caret inline-block h-3.5 w-px bg-fg" />
        <span className="ml-auto rounded-md bg-surface-2 px-1.5 py-0.5 text-micro text-faint">2 results</span>
      </div>
      <ul className="mt-2 space-y-1.5">
        {[
          { s: "linkedin" as const, t: "Pricing lessons from our first year", n: <>Anchor on value, not seats. Try this for the <mark className="landing-mark">Q3 plans</mark>.</> },
          { s: "article" as const, t: "Notes on value-based pricing", n: <>Share with the team before <mark className="landing-mark">Q3 plans</mark> review.</> },
        ].map((r) => (
          <li key={r.t} className="rounded-xl bg-surface px-3 py-2.5 shadow-sm">
            <p className="flex items-center gap-2 text-ui font-medium">
              <SourceIcon source={r.s} /> <span className="truncate">{r.t}</span>
            </p>
            <p className="mt-1 truncate text-xs text-muted">{r.n}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NotesVisual() {
  return (
    <div aria-hidden className="space-y-2">
      <div className="rounded-xl border border-dashed border-border-strong px-3 py-2.5 text-xs text-faint line-through decoration-faint/60">This post is no longer available</div>
      <div className="rounded-xl border border-border bg-bg/60 p-3">
        <p className="type-overline">Your note</p>
        <p className="mt-1 text-ui leading-relaxed">Hire for slope, not intercept. Ask about the last thing they taught themselves.</p>
        <p className="mt-2 flex gap-1">
          <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-micro text-muted">#hiring</span>
          <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-micro text-muted">#interviews</span>
        </p>
      </div>
    </div>
  );
}

function CollectionsVisual() {
  return (
    <ul aria-hidden className="space-y-1.5">
      {[
        { n: "Hiring", c: 12, pin: true, dot: "bg-emerald-500" },
        { n: "Thesis", c: 31, pin: false, dot: "bg-violet-500" },
        { n: "Growth", c: 8, pin: false, dot: "bg-amber-500" },
      ].map((x) => (
        <li key={x.n} className="flex items-center gap-2.5 rounded-xl border border-border bg-bg/60 px-3 py-2 text-ui">
          <span className={cn("h-2 w-2 rounded-full", x.dot)} />
          {x.n}
          {x.pin && <Pin className="h-3 w-3 text-faint" />}
          <span className="ml-auto tabular-nums text-faint">{x.c}</span>
        </li>
      ))}
    </ul>
  );
}

function SourcesVisual() {
  const rows = [
    { s: "linkedin" as const, l: "LinkedIn post" },
    { s: "paper" as const, l: "Research paper" },
    { s: "github" as const, l: "GitHub repository" },
    { s: "youtube" as const, l: "YouTube video" },
    { s: "article" as const, l: "Article or blog" },
  ];
  return (
    <div aria-hidden className="flex flex-wrap gap-2">
      {rows.map((r, i) => (
        <span key={r.l} className="landing-float inline-flex items-center gap-2 rounded-full border border-border bg-bg/60 px-3.5 py-2 text-ui shadow-sm" style={{ animationDelay: `${i * 400}ms` }}>
          <SourceIcon source={r.s} /> {r.l}
        </span>
      ))}
      <p className="mt-2 w-full text-xs text-faint">Detected from the link. Filter by any of them later.</p>
    </div>
  );
}

function SaveVisual() {
  return (
    <div aria-hidden className="flex items-center gap-2 rounded-2xl border border-border bg-bg/60 p-2">
      <span className="min-w-0 flex-1 truncate rounded-xl bg-surface px-3 py-2.5 font-mono text-xs text-muted shadow-sm">linkedin.com/posts/ada-lovelace_pricing…</span>
      <span className="rounded-xl bg-fg px-3.5 py-2.5 text-ui font-medium text-bg">Save</span>
    </div>
  );
}

function ExportVisual() {
  return (
    <div aria-hidden className="flex items-center gap-2">
      {["CSV", "JSON"].map((f) => (
        <span key={f} className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg/60 px-3.5 py-2.5 font-mono text-xs shadow-sm">
          <Download className="h-3.5 w-3.5 text-faint" /> postshelf.{f.toLowerCase()}
        </span>
      ))}
    </div>
  );
}

export function FeaturesBento() {
  return (
    <SpotlightGrid className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
      <Card icon={Search} title="Search your own words" body="Find anything by title, your notes, the author or the website, not by scrolling a feed." className="lg:col-span-4">
        <SearchVisual />
      </Card>
      <Card icon={StickyNote} title="Your notes outlive the post" body="If a post is deleted later, your title, notes and tags are still here." className="lg:col-span-2">
        <NotesVisual />
      </Card>
      <Card icon={FolderOpen} title="Collections, tags and pins" body="File things into “Hiring” or “Thesis”, tag across them, pin what you use most." className="lg:col-span-2">
        <CollectionsVisual />
      </Card>
      <Card icon={Layers} title="More than LinkedIn" body="Articles, papers, GitHub repositories and YouTube videos live in the same library." className="lg:col-span-4">
        <SourcesVisual />
      </Card>
      <Card icon={Zap} title="Save in seconds" body="Paste a link and add a note. A browser extension for right-click saving is on its way." className="lg:col-span-3">
        <SaveVisual />
      </Card>
      <Card icon={Download} title="Your data, any time" body="Export the whole library as CSV or JSON, or delete your account and everything in it." className="lg:col-span-3">
        <ExportVisual />
      </Card>
    </SpotlightGrid>
  );
}
