"use client";

import { useState } from "react";
import { Check, Copy, Globe, Link2, Lock, RefreshCw, UserPlus } from "lucide-react";
import { SourceIcon } from "@/components/app/source-badge";
import { cn } from "@/lib/utils";

/*
 * Interactive sample of collection sharing: the left card mirrors the real
 * Share dialog, the right frame shows what someone opening the link sees.
 * Sample data only; nothing is sent anywhere.
 */

const ITEMS = [
  { source: "linkedin" as const, title: "How we run design critiques with a team of 40", meta: "LinkedIn · Product design", tags: ["critique", "process"] },
  { source: "article" as const, title: "The checklist manifesto for interfaces", meta: "Article · uxdesign.cc", tags: ["checklists"] },
  { source: "youtube" as const, title: "Designing for trust: a 20 minute talk", meta: "YouTube · Config", tags: ["trust"] },
  { source: "paper" as const, title: "Measuring perceived usability at scale", meta: "Paper · arXiv", tags: ["research"] },
];

const PEOPLE = [
  { email: "maya@studio.co", state: "Can view" },
  { email: "dev@studio.co", state: "Invited" },
];

function token() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function ShareDemo() {
  const [on, setOn] = useState(true);
  const [tok, setTok] = useState("k7fq2xm9ta");
  const [copied, setCopied] = useState(false);
  const [flash, setFlash] = useState(0);
  const url = `postshelf.vercel.app/s/${tok}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the link stays selectable in the field.
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch">
      {/* Share dialog */}
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-[0_24px_60px_-30px_rgb(16_16_20/0.25)] sm:p-7">
        <p className="type-overline">Share collection</p>
        <h3 className="mt-1 text-lg font-semibold tracking-tight">Design research</h3>

        <div className="mt-6 flex items-start justify-between gap-4">
          <div>
            <p className="type-h3 flex items-center gap-1.5">
              <Link2 className="h-4 w-4" aria-hidden /> Anyone with the link
            </p>
            <p className="mt-0.5 text-ui text-muted">{on ? "Anyone who has the link can view, without signing in." : "Off. Only you and people you invite can view."}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Share with anyone who has the link (demo)"
            onClick={() => {
              // Like the app: turning sharing off deletes the link, so turning it on makes a new one.
              if (!on) {
                setTok(token());
                setFlash((n) => n + 1);
              }
              setOn(!on);
            }}
            className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200", on ? "bg-fg" : "bg-surface-3")}
          >
            <span className={cn("absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-bg shadow-sm transition-transform duration-200 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]", on && "translate-x-5")} />
          </button>
        </div>

        <div className={cn("grid transition-[grid-template-rows,opacity] duration-300", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="overflow-hidden">
            <div className="mt-4 flex gap-2">
              <div key={flash} className={cn("flex h-9 min-w-0 flex-1 items-center rounded-lg border border-border bg-bg px-3 font-mono text-xs text-muted", flash > 0 && "landing-flash")}>
                <span className="truncate">{url}</span>
              </div>
              <button type="button" onClick={copy} tabIndex={on ? 0 : -1} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-ui font-medium transition-colors hover:bg-surface-2">
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <button
              type="button"
              tabIndex={on ? 0 : -1}
              onClick={() => {
                setTok(token());
                setFlash((n) => n + 1);
              }}
              className="mt-2 inline-flex items-start gap-1 text-left text-ui text-muted transition-colors hover:text-fg"
            >
              <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Create a new link (the old one stops working)
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <p className="type-h3 flex items-center gap-1.5">
            <UserPlus className="h-4 w-4" aria-hidden /> People
          </p>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {PEOPLE.map((p) => (
              <li key={p.email} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-micro font-semibold uppercase text-muted">{p.email[0]}</span>
                  <span className="truncate">{p.email}</span>
                </span>
                <span className="shrink-0 text-xs text-faint">{p.state}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-faint">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Your private notes are never shared.
          </p>
        </div>
      </div>

      {/* What the visitor sees */}
      <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_24px_60px_-30px_rgb(16_16_20/0.25)]">
        <div className="flex items-center gap-3 border-b border-border bg-surface-2/60 px-4 py-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-md bg-bg px-3 py-1 font-mono text-[11px] text-faint">
            <Globe className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{url}</span>
          </span>
          <span className="hidden rounded-full bg-surface-3 px-2 py-0.5 text-micro font-medium text-muted sm:inline">Not signed in</span>
        </div>

        <div className="relative flex-1 p-5 sm:p-7" aria-live="polite">
          {on ? (
            <div key={`on-${tok}`} className="landing-pop">
              <p className="type-overline">Shared by Aanya · read-only</p>
              <h4 className="mt-1 text-xl font-semibold tracking-tight">Design research</h4>
              <p className="mt-1 text-sm text-muted">Talks, posts and papers our team keeps coming back to.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {ITEMS.map((it, i) => (
                  <li key={it.title} className="landing-pop rounded-2xl border border-border bg-bg/60 p-4" style={{ animationDelay: `${80 + i * 60}ms` }}>
                    <p className="flex items-center gap-1.5 text-xs text-faint">
                      <SourceIcon source={it.source} /> {it.meta}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug">{it.title}</p>
                    <p className="mt-3 flex flex-wrap gap-1">
                      {it.tags.map((t) => (
                        <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-micro text-muted">#{t}</span>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div key="off" className="landing-pop flex h-full min-h-72 flex-col items-center justify-center text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-muted">
                <Lock className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-4 font-semibold tracking-tight">This link doesn’t work</p>
              <p className="mt-1 max-w-xs text-sm text-muted">The owner turned sharing off, so this link is gone for good. Turning sharing on again creates a new link.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
