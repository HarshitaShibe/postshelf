"use client";
import Link from "next/link";

import { useEffect, useState } from "react";
import { Bookmark, Check, CornerDownLeft, MousePointer2, Search } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { SourceIcon } from "@/components/app/source-badge";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Spot something worth keeping", body: "Paste the link into Postshelf. Soon you’ll be able to right-click it with the browser extension. No LinkedIn login, no scraping." },
  { title: "Say why it matters", body: "Add a note in your own words, drop it in a collection and tag it. That's what makes it findable later." },
  { title: "Find it again in seconds", body: "Search your titles, notes, authors and tags. Filter by source. Months later it's one query away." },
];

const AUTO_MS = 6000;

export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), AUTO_MS);
    return () => window.clearTimeout(t);
  }, [step, paused]);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <ol className="space-y-2" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={step === i ? "step" : undefined}
              className={cn(
                "relative w-full overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300",
                step === i ? "border-border bg-surface shadow-md" : "border-transparent hover:bg-surface/60",
              )}
            >
              <span className="flex items-baseline gap-4">
                <span className={cn("font-mono text-xs tabular-nums transition-colors", step === i ? "text-accent" : "text-faint")}>0{i + 1}</span>
                <span>
                  <span className={cn("block text-lg font-medium tracking-tight transition-colors", step === i ? "text-fg" : "text-muted")}>{s.title}</span>
                  <span className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]", step === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                    <span className="overflow-hidden">
                      <span className="block pt-2 text-reading text-muted">{s.body}</span>
                    </span>
                  </span>
                </span>
              </span>
              {step === i && !paused && (
                <span aria-hidden key={`bar-${step}`} className="landing-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent/70" style={{ animationDuration: `${AUTO_MS}ms` }} />
              )}
            </button>
          </li>
        ))}
      </ol>

      <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-border bg-surface-2 shadow-[0_30px_80px_-30px_rgb(30_27_75/0.35)]">
        <div aria-hidden className="absolute inset-0 bg-[url(/landing/aurora.svg)] bg-cover bg-center opacity-80 dark:opacity-40" />
        <div className="absolute inset-0 grid place-items-center p-6 sm:p-10">
          <div key={step} className="landing-pop w-full max-w-md">
            {step === 0 && <SpotScene />}
            {step === 1 && <NoteScene />}
            {step === 2 && <FindScene />}
          </div>
        </div>
      </div>
    </div>
  );
}

function SpotScene() {
  return (
    <div className="relative">
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-md">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-300 to-rose-200" aria-hidden />
          <div className="space-y-1.5">
            <div className="h-2.5 w-28 rounded bg-surface-3" />
            <div className="h-2 w-20 rounded bg-surface-2" />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-2.5 w-full rounded bg-surface-3" />
          <div className="h-2.5 w-11/12 rounded bg-surface-3" />
          <div className="h-2.5 w-3/5 rounded bg-surface-3" />
        </div>
        <div className="mt-4 h-24 rounded-xl bg-gradient-to-br from-indigo-200/70 via-violet-100 to-amber-100 dark:from-indigo-500/30 dark:via-violet-500/20 dark:to-amber-500/20" />
      </div>
      <div className="absolute -bottom-6 right-2 w-52 rounded-xl border border-border bg-surface p-1 text-ui shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] sm:right-6">
        <p className="rounded-md px-2.5 py-1.5 text-muted">Open link in new tab</p>
        <p className="rounded-md px-2.5 py-1.5 text-muted">Copy link address</p>
        <div className="my-1 h-px bg-border" />
        <p className="flex items-center gap-2 rounded-md bg-accent px-2.5 py-1.5 font-medium text-accent-fg">
          <Bookmark className="h-3.5 w-3.5" aria-hidden /> Save to Postshelf
        </p>
      </div>
      <Link href="/get-extension" className="absolute -top-3 left-4 rounded-full border border-border bg-surface px-2.5 py-1 text-micro font-medium text-muted shadow-sm hover:text-fg">Browser extension · get it →</Link>
      <MousePointer2 className="landing-float absolute -bottom-3 right-0 h-5 w-5 fill-fg text-bg drop-shadow sm:right-4" aria-hidden />
    </div>
  );
}

function NoteScene() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-md">
      <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <LogoMark className="h-6 w-6" /> Save to your library
      </div>
      <p className="mt-4 text-micro font-medium text-faint">Title</p>
      <p className="mt-1 rounded-lg border border-border bg-surface-2/60 px-3 py-2 text-ui">Pricing lessons from our first year</p>
      <p className="mt-3 text-micro font-medium text-faint">Your note</p>
      <p className="mt-1 rounded-lg border border-accent/50 bg-surface px-3 py-2 text-ui leading-relaxed ring-4 ring-accent/10">
        Anchor on value, not seats. Try this for the Q3 plans<span className="landing-caret ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-fg" />
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-fg px-2.5 py-1 text-micro text-bg">Growth</span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-micro text-muted">#pricing</span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-micro text-muted">#saas</span>
      </div>
      <div className="mt-4 flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-fg px-3 py-1.5 text-xs font-medium text-bg">
          <Check className="h-3.5 w-3.5" aria-hidden /> Save
        </span>
      </div>
    </div>
  );
}

function FindScene() {
  const rows = [
    { s: "linkedin" as const, t: "Pricing lessons from our first year", hit: true },
    { s: "article" as const, t: "Notes on value-based pricing", hit: false },
    { s: "youtube" as const, t: "Pricing teardown: three SaaS pages", hit: false },
  ];
  return (
    <div className="rounded-2xl border border-border bg-surface p-3 shadow-md">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/60 px-3 py-2.5">
        <Search className="h-4 w-4 text-faint" aria-hidden />
        <span className="text-sm">
          pricing<span className="landing-caret ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-fg" />
        </span>
        <kbd className="ml-auto inline-flex items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-faint">
          <CornerDownLeft className="h-3 w-3" aria-hidden />
        </kbd>
      </div>
      <ul className="mt-2 space-y-1">
        {rows.map((r, i) => (
          <li
            key={r.t}
            className={cn("landing-pop flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-ui", r.hit ? "bg-accent-soft text-fg" : "text-muted")}
            style={{ animationDelay: `${120 + i * 80}ms` }}
          >
            <SourceIcon source={r.s} />
            <span className="truncate">{r.t}</span>
            {r.hit && <span className="ml-auto shrink-0 text-micro text-accent">best match</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
