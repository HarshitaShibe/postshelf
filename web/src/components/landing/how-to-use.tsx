"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, CalendarDays, FolderTree, Inbox, Link2, MousePointer2, Plus, Puzzle, Search, Share2, Users } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { useBrowser } from "@/components/get-extension";
import { cn } from "@/lib/utils";

type Way = { id: string; tab: string; icon: ReactNode; title: string; steps: ReactNode[]; cta: { href: string; label: string }; visual: ReactNode };

const K = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded-md border border-border bg-surface px-1.5 py-px font-mono text-[11px] text-fg shadow-[0_1px_0_var(--border)]">{children}</kbd>
);

const WAYS: Way[] = [
  {
    id: "extension",
    tab: "Chrome, Edge, Brave",
    icon: <Puzzle className="h-4 w-4" />,
    title: "With the browser extension",
    steps: [
      <>Install it once from the download page. It takes about two minutes.</>,
      <>
        <b>Right-click</b> any link, image or LinkedIn post → <b>Save to Postshelf</b>.
      </>,
      <>
        Or click the Postshelf icon, or press <K>Alt</K> <K>Shift</K> <K>S</K>, to save the page you&apos;re reading.
      </>,
      <>Pick the library, a collection and tags, then save. Already saved? It tells you.</>,
    ],
    cta: { href: "/get-extension", label: "Get the extension" },
    visual: <ContextMenuVisual />,
  },
  {
    id: "bookmark",
    tab: "Safari, Firefox, iPhone",
    icon: <Bookmark className="h-4 w-4" />,
    title: "With the Save bookmark",
    steps: [
      <>
        In Postshelf, open <b>Settings → Save from any browser</b>.
      </>,
      <>Drag the button to your bookmarks bar. On iPhone or iPad, follow the three steps shown there.</>,
      <>On any page, click the bookmark. Postshelf opens with that page&apos;s link filled in.</>,
      <>Nothing to install, and it works in every browser.</>,
    ],
    cta: { href: "/signup", label: "Create an account to get it" },
    visual: <BookmarkVisual />,
  },
  {
    id: "app",
    tab: "Inside Postshelf",
    icon: <Plus className="h-4 w-4" />,
    title: "By pasting a link",
    steps: [
      <>
        Press <K>N</K> anywhere in the app, or click <b>Save post</b>.
      </>,
      <>Paste the link. Short links like lnkd.in are followed and tracking is removed.</>,
      <>A title is suggested. Change it to something you&apos;ll recognise, then save.</>,
      <>
        Press <K>/</K> to search at any time.
      </>,
    ],
    cta: { href: "/signup", label: "Start for free" },
    visual: <PasteVisual />,
  },
];

const AFTER = [
  { icon: <Inbox className="h-4 w-4" />, title: "Sort your Inbox", body: "Anything saved without a collection waits in the Inbox, with a suggested home. File it in one click, or mark it done." },
  { icon: <FolderTree className="h-4 w-4" />, title: "Collections and tags", body: "Collections are the shelves; tags cut across them. Add a note on why it mattered: that's what you'll search for later." },
  { icon: <Search className="h-4 w-4" />, title: "Search like you think", body: null },
  { icon: <CalendarDays className="h-4 w-4" />, title: "Pages", body: "Write documents, keep spreadsheets and plan on calendars next to your library, and link saved items into them." },
  { icon: <Users className="h-4 w-4" />, title: "Workspaces", body: "A shared library for a team, class or project, with roles and discussions. The extension can save straight into it." },
  { icon: <Share2 className="h-4 w-4" />, title: "Share", body: "Send a collection or page as a read-only link, or invite people by email. Your private notes are never shared." },
];

const QUERIES = ['author:"Jane Doe"', "tag:ai", "site:arxiv.org", "is:favorite", "after:2026-01-01", '-"job post"'];

export function HowToUse() {
  const browser = useBrowser();
  const [picked, setPicked] = useState<number | null>(null);
  // Until the visitor picks, start on what fits their browser.
  const active = picked ?? (browser && !browser.supported ? 1 : 0);
  const way = WAYS[active];

  return (
    <div>
      <p className="type-overline mb-3">1 · Pick how you&apos;ll save</p>
      <div role="tablist" aria-label="Ways to save" className="flex flex-wrap gap-2">
        {WAYS.map((w, i) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            id={`way-tab-${w.id}`}
            aria-selected={active === i}
            aria-controls={`way-panel-${w.id}`}
            onClick={() => setPicked(i)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors",
              active === i ? "border-fg bg-fg text-bg" : "border-border bg-surface text-muted hover:border-border-strong hover:text-fg",
            )}
          >
            {w.icon}
            {w.tab}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`way-panel-${way.id}`}
        aria-labelledby={`way-tab-${way.id}`}
        className="mt-5 grid items-center gap-8 rounded-[28px] border border-border bg-surface p-6 shadow-sm sm:p-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-12"
      >
        <div>
          <h3 className="text-xl font-semibold tracking-tight">{way.title}</h3>
          <ol className="mt-5 space-y-3.5">
            {way.steps.map((s, i) => (
              <li key={i} className="flex gap-3.5 text-reading text-muted">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 font-mono text-xs tabular-nums text-fg">{i + 1}</span>
                <span className="[&_b]:font-medium [&_b]:text-fg">{s}</span>
              </li>
            ))}
          </ol>
          <Link href={way.cta.href} className="group mt-7 inline-flex h-10 items-center gap-1.5 rounded-full bg-fg px-5 text-sm font-medium text-bg transition-opacity hover:opacity-90">
            {way.cta.label}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <div aria-hidden className="relative grid min-h-64 place-items-center overflow-hidden rounded-2xl border border-border bg-surface-2 p-6">
          <div className="absolute inset-0 bg-[url(/landing/aurora.svg)] bg-cover bg-center opacity-50 dark:opacity-25" />
          <div key={way.id} className="landing-rise relative w-full max-w-xs">
            {way.visual}
          </div>
        </div>
      </div>

      <p className="type-overline mb-3 mt-14">2 · Then make it findable</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {AFTER.map((a) => (
          <li key={a.title} className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
            <p className="flex items-center gap-2.5 font-medium">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]" aria-hidden>
                {a.icon}
              </span>
              {a.title}
            </p>
            {a.body ? (
              <p className="mt-2.5 text-ui leading-relaxed text-muted">{a.body}</p>
            ) : (
              <>
                <p className="mt-2.5 text-ui leading-relaxed text-muted">Plain words search titles, notes, authors and links. Narrow it down with:</p>
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {QUERIES.map((q) => (
                    <code key={q} className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11.5px] text-fg">
                      {q}
                    </code>
                  ))}
                </p>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContextMenuVisual() {
  return (
    <div className="relative">
      <p className="mb-3 truncate rounded-lg bg-surface px-3 py-2 text-ui text-[var(--accent)] underline underline-offset-4 shadow-sm">
        <Link2 className="mr-1.5 inline h-3.5 w-3.5" />
        linkedin.com/posts/a-great-idea
      </p>
      <div className="ml-10 w-56 rounded-xl border border-border bg-surface p-1 text-[13px] shadow-xl">
        {["Open link in new tab", "Copy link address"].map((t) => (
          <p key={t} className="rounded-md px-2.5 py-1.5 text-muted">
            {t}
          </p>
        ))}
        <p className="my-1 h-px bg-border" />
        <p className="flex items-center gap-2 rounded-md bg-[var(--accent-soft)] px-2.5 py-1.5 font-medium text-fg">
          <LogoMark className="h-4 w-4" /> Save to Postshelf
        </p>
      </div>
      <MousePointer2 className="landing-float absolute -bottom-3 left-52 h-5 w-5 fill-fg text-bg drop-shadow" />
    </div>
  );
}

function BookmarkVisual() {
  return (
    <div className="rounded-xl border border-border bg-surface shadow-xl">
      <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        <span className="ml-2 h-5 flex-1 truncate rounded-md bg-surface-2 px-2 text-[11px] leading-5 text-faint">arxiv.org/abs/2601.01234</span>
      </div>
      <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-[11.5px] text-muted">
        <span className="rounded-md px-1.5 py-0.5">News</span>
        <span className="flex items-center gap-1 whitespace-nowrap rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-medium text-fg">
          <Bookmark className="h-3 w-3 text-[var(--accent)]" /> Save to Postshelf
        </span>
        <span className="rounded-md px-1.5 py-0.5">Docs</span>
      </div>
      <div className="space-y-2 p-4">
        <p className="h-2.5 w-3/4 rounded bg-surface-2" />
        <p className="h-2.5 w-full rounded bg-surface-2" />
        <p className="h-2.5 w-5/6 rounded bg-surface-2" />
      </div>
    </div>
  );
}

function PasteVisual() {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-xl">
      <p className="text-[13px] font-medium">Save a post or link</p>
      <p className="mt-3 text-[11px] text-faint">Link</p>
      <p className="mt-1 truncate rounded-lg border border-[var(--accent)] px-2.5 py-1.5 text-[12px] text-fg shadow-[0_0_0_3px_var(--accent-soft)]">https://github.com/vercel/next.js</p>
      <p className="mt-2.5 text-[11px] text-faint">Title</p>
      <p className="mt-1 rounded-lg border border-border px-2.5 py-1.5 text-[12px] text-fg">Next.js, for the side project</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[11px] text-faint">
          Press <K>N</K> to open
        </span>
        <span className="rounded-full bg-fg px-3 py-1 text-[11px] font-medium text-bg">Save post</span>
      </div>
    </div>
  );
}
