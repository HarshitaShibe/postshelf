import type { ReactNode } from "react";
import { Check, Link2, Play } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import { cn } from "@/lib/utils";

/*
 * Four everyday use cases, each with a drawn picture (pure HTML/CSS, no
 * third-party images, so nothing loads from other sites).
 */

const CASES: { title: string; body: string; chips: string[]; picture: ReactNode; tint: string }[] = [
  {
    title: "Learn from what you watch and read",
    body: "Keep the talks, tutorials and articles that taught you something, with the one line you want to remember.",
    chips: ["Courses", "Talks", "How-tos"],
    picture: <LearnPicture />,
    tint: "from-sky-200/80 via-indigo-100 to-violet-200/70 dark:from-sky-500/25 dark:via-indigo-500/15 dark:to-violet-500/25",
  },
  {
    title: "Grow your career",
    body: "Save advice, interview tips and job posts from LinkedIn the moment you see them, not after they’ve scrolled away.",
    chips: ["Interview prep", "Advice", "Jobs"],
    picture: <CareerPicture />,
    tint: "from-amber-200/80 via-orange-100 to-rose-200/70 dark:from-amber-500/25 dark:via-orange-500/15 dark:to-rose-500/25",
  },
  {
    title: "Share the good stuff with your team",
    body: "Build a reading list for onboarding or a project, and send it as one link. No account needed to open it.",
    chips: ["Onboarding", "Team reads", "Research"],
    picture: <TeamPicture />,
    tint: "from-emerald-200/80 via-teal-100 to-sky-200/70 dark:from-emerald-500/25 dark:via-teal-500/15 dark:to-sky-500/25",
  },
  {
    title: "Plan your next project",
    body: "Collect the repositories, guides and examples you’ll need, all in one place for when you start building.",
    chips: ["Side project", "Inspiration", "Tools"],
    picture: <ProjectPicture />,
    tint: "from-violet-200/80 via-fuchsia-100 to-rose-200/70 dark:from-violet-500/25 dark:via-fuchsia-500/15 dark:to-rose-500/25",
  },
];

export function UseCases() {
  return (
    <ul className="grid gap-5 lg:grid-cols-2">
      {CASES.map((c) => (
        <li key={c.title} className="landing-reveal group overflow-hidden rounded-3xl border border-border bg-surface shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgb(16_16_20/0.3)]">
          <div className={cn("relative h-72 overflow-hidden bg-gradient-to-br", c.tint)}>
            <div aria-hidden className="absolute inset-0 grid place-items-center p-6 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] sm:p-8">
              {c.picture}
            </div>
          </div>
          <div className="border-t border-border p-6 sm:p-7">
            <h3 className="text-lg font-semibold tracking-tight">{c.title}</h3>
            <p className="mt-2 text-reading text-muted">{c.body}</p>
            <p className="mt-4 flex flex-wrap gap-1.5">
              {c.chips.map((ch) => (
                <span key={ch} className="rounded-full border border-border bg-bg/60 px-2.5 py-1 text-xs text-muted">{ch}</span>
              ))}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Pictures ---------- */

function Frame({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-white/70 bg-surface shadow-[0_18px_40px_-18px_rgb(16_16_20/0.35)] dark:border-white/10", className)}>{children}</div>;
}

function LearnPicture() {
  return (
    <div className="relative w-full max-w-[16.5rem]">
      <Frame className="overflow-hidden">
        <div className="relative aspect-video bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgb(255_255_255/0.35),transparent_55%)]" />
          <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg">
            <Play className="ml-0.5 h-5 w-5 fill-neutral-900 text-neutral-900" />
          </span>
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-micro text-white">18:42</span>
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/30">
            <span className="block h-full w-2/3 bg-red-500" />
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2.5 text-ui font-medium">
          <SourceIcon source="youtube" /> <span className="truncate">Designing systems that scale</span>
        </div>
      </Frame>
      <Frame className="absolute -bottom-6 -right-3 w-44 rotate-2 p-3 sm:-right-8">
        <p className="type-overline">Your note</p>
        <p className="mt-1 text-xs leading-relaxed">
          The caching idea at <span className="rounded bg-accent-soft px-1 font-medium text-accent">12:40</span> is the key bit.
        </p>
      </Frame>
    </div>
  );
}

function CareerPicture() {
  return (
    <div className="relative w-full max-w-xs">
      <Frame className="p-4">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-amber-300 to-rose-400" />
          <div className="min-w-0">
            <p className="text-ui font-semibold leading-tight">Priya Sharma</p>
            <p className="text-micro text-faint">Engineering manager · 2d</p>
          </div>
          <SourceIcon source="linkedin" className="ml-auto" />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">5 questions I ask in every interview, and what a great answer sounds like…</p>
        <div className="mt-3 h-16 rounded-xl bg-gradient-to-br from-amber-200 via-orange-200 to-rose-300 dark:from-amber-500/40 dark:via-orange-500/30 dark:to-rose-500/40" />
      </Frame>
      <Frame className="absolute -bottom-4 left-1/2 flex w-max -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-white">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
        Saved to Interview prep
      </Frame>
    </div>
  );
}

function TeamPicture() {
  const people = [
    { i: "A", c: "from-emerald-400 to-teal-500" },
    { i: "M", c: "from-sky-400 to-indigo-500" },
    { i: "R", c: "from-amber-400 to-rose-500" },
  ];
  return (
    <Frame className="w-full max-w-xs p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ui font-semibold">Onboarding reading</p>
          <p className="text-micro text-faint">12 items · shared</p>
        </div>
        <span className="flex -space-x-2">
          {people.map((p) => (
            <span key={p.i} className={cn("flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-micro font-semibold text-white ring-2 ring-surface", p.c)}>
              {p.i}
            </span>
          ))}
        </span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {[
          { s: "article" as const, t: "How we write and ship" },
          { s: "linkedin" as const, t: "Our first year, in one post" },
          { s: "paper" as const, t: "The architecture overview" },
        ].map((r) => (
          <li key={r.t} className="flex items-center gap-2 rounded-lg bg-surface-2/70 px-2.5 py-1.5 text-xs">
            <SourceIcon source={r.s} /> <span className="truncate">{r.t}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-border-strong px-2.5 py-1.5 font-mono text-micro text-muted">
        <Link2 className="h-3 w-3 shrink-0" /> <span className="truncate">postshelf.vercel.app/s/k7fq2xm9ta</span>
      </p>
    </Frame>
  );
}

function ProjectPicture() {
  const tiles = [
    { s: "github" as const, t: "Starter template", c: "from-neutral-600 to-neutral-900" },
    { s: "article" as const, t: "Deploy guide", c: "from-violet-400 to-fuchsia-500" },
    { s: "youtube" as const, t: "Build walkthrough", c: "from-rose-400 to-orange-400" },
    { s: "paper" as const, t: "Design notes", c: "from-sky-400 to-indigo-500" },
  ];
  return (
    <div className="w-full max-w-xs">
      <p className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium shadow-sm">
        <span className="h-2 w-2 rounded-full bg-violet-500" /> Side project
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map((t, i) => (
          <Frame key={t.t} className={cn("overflow-hidden", i % 2 === 1 && "translate-y-3")}>
            <div className={cn("h-12 bg-gradient-to-br", t.c)} />
            <p className="flex items-center gap-1.5 px-2.5 py-2 text-micro font-medium">
              <SourceIcon source={t.s} /> <span className="truncate">{t.t}</span>
            </p>
          </Frame>
        ))}
      </div>
    </div>
  );
}
