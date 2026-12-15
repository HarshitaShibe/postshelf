"use client";

import { useState } from "react";
import { BookOpen, BriefcaseBusiness, GraduationCap, Rocket } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import type { Source } from "@/lib/source";
import { cn } from "@/lib/utils";

type Item = { s: Source; t: string; note: string };
const CASES: { id: string; icon: typeof Rocket; label: string; pitch: string; collections: string[]; items: Item[] }[] = [
  {
    id: "founders",
    icon: Rocket,
    label: "Founders",
    pitch: "Keep the pricing threads, hiring playbooks and launch teardowns you'll need next quarter.",
    collections: ["Pricing", "Hiring", "Fundraising"],
    items: [
      { s: "linkedin", t: "What we learned raising prices twice", note: "Grandfather existing users for 6 months." },
      { s: "article", t: "The first 10 hires playbook", note: "Steal the scorecard template." },
      { s: "youtube", t: "Launch teardown: from 0 to 1,000 users", note: "The waitlist trick at 12:40." },
    ],
  },
  {
    id: "researchers",
    icon: BookOpen,
    label: "Researchers",
    pitch: "Papers, repositories and the LinkedIn threads that explain them, side by side with your notes.",
    collections: ["Thesis", "Reading group", "Methods"],
    items: [
      { s: "paper", t: "A survey of retrieval-augmented generation", note: "Table 3 for the related-work chapter." },
      { s: "github", t: "Reference implementation and eval scripts", note: "Re-run with our dataset." },
      { s: "linkedin", t: "A thread summarising the paper's key results", note: "Good intuition for section 2." },
    ],
  },
  {
    id: "recruiters",
    icon: BriefcaseBusiness,
    label: "Recruiters",
    pitch: "Save candidate posts and great job descriptions, and tag them by role so they're ready when a req opens.",
    collections: ["Backend roles", "Design", "Sourcing ideas"],
    items: [
      { s: "linkedin", t: "An engineer's write-up on scaling Postgres", note: "Strong fit for the platform role." },
      { s: "article", t: "How we write job descriptions people finish", note: "Use the 'first 90 days' section." },
      { s: "linkedin", t: "Portfolio post: redesigning a checkout flow", note: "Reach out in March." },
    ],
  },
  {
    id: "students",
    icon: GraduationCap,
    label: "Students",
    pitch: "Collect lectures, career advice and project ideas, and find them again at exam or interview time.",
    collections: ["Interview prep", "Projects", "Courses"],
    items: [
      { s: "youtube", t: "System design interview, explained", note: "Watch before the onsite." },
      { s: "linkedin", t: "How I landed my first internship", note: "Cold email template at the end." },
      { s: "github", t: "Awesome beginner-friendly open source", note: "Pick one for the summer." },
    ],
  },
];

export function UseCases() {
  const [id, setId] = useState(CASES[0].id);
  const c = CASES.find((x) => x.id === id)!;

  return (
    <div>
      <div role="tablist" aria-label="Who it's for" className="mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1 shadow-sm [scrollbar-width:none]">
        {CASES.map(({ id: cid, icon: Icon, label }) => (
          <button
            key={cid}
            type="button"
            role="tab"
            id={`uc-tab-${cid}`}
            aria-selected={id === cid}
            aria-controls="uc-panel"
            onClick={() => setId(cid)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-all duration-200",
              id === cid ? "bg-fg text-bg shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      <div id="uc-panel" role="tabpanel" aria-labelledby={`uc-tab-${id}`} className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div key={`${id}-text`} className="landing-pop">
          <p className="text-2xl font-semibold leading-snug tracking-tight sm:text-[28px]">{c.pitch}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {c.collections.map((name) => (
              <span key={name} className="rounded-full border border-border bg-surface px-3 py-1 text-[13px] text-muted">
                {name}
              </span>
            ))}
          </div>
        </div>
        <ul key={`${id}-items`} className="space-y-3">
          {c.items.map((it, i) => (
            <li
              key={it.t}
              className="landing-pop flex items-start gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-transform duration-300 hover:-translate-y-0.5"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted">
                <SourceIcon source={it.s} className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium tracking-tight">{it.t}</span>
                <span className="mt-1 block text-[13.5px] text-muted">
                  <span className="text-faint">Your note: </span>
                  {it.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
