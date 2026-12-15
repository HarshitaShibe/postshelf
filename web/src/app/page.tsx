import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, Check, Mail, Plus, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { SourceIcon } from "@/components/app/source-badge";
import { buttonClasses } from "@/components/ui/button";
import { DemoLibrary } from "@/components/landing/demo-library";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FeaturesBento } from "@/components/landing/features-bento";
import { APP_NAME, APP_TAGLINE, CONTACT_EMAIL } from "@/lib/site";
import { UseCases } from "@/components/landing/use-cases";
import { ShareDemo } from "@/components/landing/share-demo";
import { cn } from "@/lib/utils";

const SOURCES = [
  { s: "linkedin" as const, label: "LinkedIn posts" },
  { s: "paper" as const, label: "Research papers" },
  { s: "github" as const, label: "GitHub repositories" },
  { s: "youtube" as const, label: "YouTube videos" },
  { s: "article" as const, label: "Articles and blogs" },
  { s: "article" as const, label: "Newsletters" },
  { s: "paper" as const, label: "Docs and guides" },
];

const FAQ = [
  { q: "Does Postshelf read my LinkedIn account or posts?", a: "No. You choose what to save. We keep the link, plus the title, notes and tags you write. We never ask for your LinkedIn login, never touch your cookies and never scrape pages." },
  { q: "What can I save?", a: "Any link: LinkedIn posts, articles and blogs, research papers, GitHub repositories and YouTube videos. Each one is sorted by its source automatically, so you can filter by it later." },
  { q: "How do I save a LinkedIn post?", a: "On LinkedIn, use “Copy link to post”, then paste it into Postshelf and add your note. A browser extension for one-click saving is on its way." },
  { q: "Can I share with my team?", a: "Yes. Create a workspace and invite people as admins, editors or viewers, share a single collection, or send a read-only link to anyone." },
  { q: "Do I have to sign in every time?", a: "No. Once you sign in, you stay signed in on that browser until you sign out, so your library is a click away. People you send a share link to don't need an account at all." },
  { q: "Is it free?", a: "Yes, Postshelf is free to use, with no credit card needed." },
  { q: "Can I get my data out, or delete it?", a: "Export your whole library as CSV or JSON at any time. Deleting your account removes it and all of its data." },
];

const STORED = ["The link you save (for non-LinkedIn links, also its public title, description and image link)", "The notes, tags and collections you create", "Who you share a collection or workspace with", "Your name and email address, to sign you in"];
const NEVER = ["The text of LinkedIn posts", "Your LinkedIn password or cookies", "LinkedIn's private APIs", "Trackers, ads or selling your data"];

function Eyebrow({ n, children, className }: { n: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("inline-flex items-center gap-2.5 text-sm font-medium text-accent", className)}>
      <span className="font-mono text-xs tabular-nums text-faint">{n}</span>
      <span aria-hidden className="h-px w-6 bg-border-strong" />
      {children}
    </p>
  );
}

export default async function LandingPage({ searchParams }: PageProps<"/">) {
  const { account } = await searchParams;
  const words = APP_TAGLINE.split(" ");

  return (
    <div className="landing relative min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 px-3 pt-2.5 sm:px-6 sm:pt-3">
        <div className="landing-header mx-auto grid h-12 max-w-7xl grid-cols-[1fr_auto] items-center rounded-full border border-border/80 bg-surface/70 pl-3.5 pr-1.5 shadow-[0_1px_2px_rgb(16_16_20/0.04),0_8px_24px_-12px_rgb(16_16_20/0.12)] backdrop-blur-xl lg:grid-cols-[1fr_auto_1fr] sm:pl-4">
          <Brand />
          <nav aria-label="Page sections" className="hidden items-center gap-1 lg:flex">
            {[["How it works", "#how"], ["Use cases", "#use-cases"], ["Sharing", "#sharing"], ["Features", "#features"], ["FAQ", "#faq"]].map(([label, href]) => (
              <a key={href} href={href} className="rounded-full px-3 py-1 text-[13.5px] text-muted transition-colors hover:bg-surface-2 hover:text-fg">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-1">
            <Link href="/login" className="whitespace-nowrap rounded-full px-3 py-1 text-[13.5px] font-medium text-muted transition-colors hover:text-fg">Sign in</Link>
            <Link href="/signup" className="group inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-fg px-4 text-[13.5px] font-medium text-bg shadow-sm transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]">
              Get started
              <ArrowRight className="hidden h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 sm:block" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {account === "deleted" && (
          <p role="status" className="mx-auto mt-4 max-w-md rounded-lg border border-border bg-surface px-4 py-2.5 text-center text-sm text-muted shadow-sm">
            Your account and all of its data have been deleted.
          </p>
        )}

        {/* Hero */}
        <section className="relative px-6 pb-20 pt-12 sm:pt-20">
          <div aria-hidden className="landing-drift pointer-events-none absolute inset-x-0 -top-24 -z-10 mx-auto h-[760px] max-w-[1400px] bg-[url(/landing/aurora.svg)] bg-cover bg-center opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)] dark:opacity-30" />
          <div className="mx-auto max-w-4xl text-center">
            <a href="#sharing" className="landing-rise group mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 py-1 pl-1 pr-3 text-xs text-muted shadow-sm backdrop-blur transition-colors hover:border-border-strong hover:text-fg">
              <span className="rounded-full bg-fg px-2 py-0.5 text-[11px] font-medium text-bg">New</span>
              <span className="sm:hidden">Share a collection</span>
              <span className="hidden sm:inline">Share a whole collection with one link</span>
              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </a>
            <h1 className="type-display mx-auto max-w-3xl">
              {words.slice(0, -2).map((w, i) => (
                <Fragment key={i}>
                  <span className="landing-word" style={{ animationDelay: `${120 + i * 70}ms` }}>{w}</span>{" "}
                </Fragment>
              ))}
              <span className="relative inline-block whitespace-nowrap">
                {words.slice(-2).map((w, j) => (
                  <Fragment key={j}>
                    {j > 0 && " "}
                    <span className="landing-word" style={{ animationDelay: `${120 + (words.length - 2 + j) * 70}ms` }}>{w}</span>
                  </Fragment>
                ))}
                <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="landing-underline pointer-events-none absolute -bottom-[0.12em] left-0 right-[0.3em] h-[0.2em] w-[calc(100%-0.3em)] text-accent">
                  <path d="M3 11c60-7 140-10 294-6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" pathLength={1} />
                </svg>
              </span>
            </h1>
            <p className="landing-rise type-lead mx-auto mt-6 max-w-xl" style={{ animationDelay: "520ms" }}>
              Save LinkedIn posts, articles, papers and videos with your own notes. Find any of them again in seconds, even months later.
            </p>
            <div className="landing-rise mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: "640ms" }}>
              <Link href="/signup" className={cn(buttonClasses("primary", "lg"), "group rounded-full px-6")}>
                Start your library
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <Link href="/login" className={cn(buttonClasses("outline", "lg"), "rounded-full px-6")}>I have an account</Link>
            </div>
            <ul className="landing-rise mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-faint" style={{ animationDelay: "720ms" }}>
              {["No credit card", "Any email address", "Export any time"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="landing-rise mx-auto mt-14 max-w-6xl sm:mt-16" style={{ animationDelay: "780ms" }}>
            <DemoLibrary />
          </div>
        </section>

        {/* Sources marquee */}
        <section aria-label="What you can save" className="border-y border-border bg-surface/50 py-6">
          <p className="mb-4 text-center text-xs font-medium uppercase tracking-[0.14em] text-faint">Save from everywhere you read</p>
          <div className="landing-marquee-mask overflow-hidden">
            <div className="landing-marquee flex w-max gap-3">
              {[...SOURCES, ...SOURCES].map((x, i) => (
                <span key={i} aria-hidden={i >= SOURCES.length || undefined} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted shadow-sm">
                  <SourceIcon source={x.s} />
                  {x.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-28">
          <div className="landing-reveal max-w-2xl">
            <Eyebrow n="01">How it works</Eyebrow>
            <h2 className="type-title mt-3">Three steps from “I’ll read this later” to actually finding it.</h2>
          </div>
          <div className="landing-reveal mt-14">
            <HowItWorks />
          </div>
        </section>

        {/* Use cases */}
        <section id="use-cases" className="scroll-mt-24 border-y border-border bg-surface/40 px-6 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="landing-reveal mx-auto mb-12 max-w-2xl text-center">
              <Eyebrow n="02">Use cases</Eyebrow>
              <h2 className="type-title mt-3">One library for everything you mean to come back to.</h2>
              <p className="type-lead mx-auto mt-4 max-w-xl">Whatever you’re into, the good stuff you find online ends up in one place, with your notes.</p>
            </div>
            <UseCases />
          </div>
        </section>

        {/* Sharing */}
        <section id="sharing" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-28">
          <div className="landing-reveal grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end">
            <div>
              <Eyebrow n="03">Sharing</Eyebrow>
              <h2 className="type-title mt-3">Send a whole collection with one link.</h2>
            </div>
            <p className="type-lead lg:pb-1.5">
              Turn on a read-only link and anyone can open it, no account needed. Invite people by email, or bring your team into a shared workspace. Try the switch below.
            </p>
          </div>
          <div className="landing-reveal mt-12">
            <ShareDemo />
          </div>
          <ul className="landing-reveal mt-8 grid gap-x-8 gap-y-3 text-sm text-muted sm:grid-cols-3">
            {[
              "Viewers see links, titles and tags. Never your private notes.",
              "Turn the link off and it stops working for everyone at once.",
              "Workspaces add admins, editors and viewers for a team library.",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 border-t border-border bg-surface/40 px-6 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="landing-reveal grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end">
              <div>
                <Eyebrow n="04">Features</Eyebrow>
                <h2 className="type-title mt-3">A library that remembers why you saved it.</h2>
              </div>
              <p className="type-lead lg:pb-1.5">Everything you need to keep ideas, and nothing that gets in the way.</p>
            </div>
            <div className="mt-12">
              <FeaturesBento />
            </div>
          </div>
        </section>

        {/* Privacy band */}
        <section id="privacy" className="scroll-mt-24 px-4 pt-24 sm:px-6 sm:pt-28">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#0f0e1a] px-6 py-20 text-white sm:px-14 sm:py-28">
            <div aria-hidden className="landing-drift absolute inset-0 bg-[url(/landing/dusk.svg)] bg-cover bg-center opacity-90" />
            <div className="relative">
              <p className="landing-reveal inline-flex items-center gap-2.5 text-sm font-medium text-white/70">
                <span className="font-mono text-xs text-white/45">05</span>
                <span aria-hidden className="h-px w-6 bg-white/25" />
                Privacy
              </p>
              <h2 className="landing-reveal type-title mt-3 max-w-3xl">We keep the link, not the post.</h2>
              <p className="landing-reveal mt-4 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">You decide what goes in. In plain terms, that means:</p>
              <div className="mt-12 grid gap-4 md:grid-cols-2">
                {[
                  { title: "What we store", items: STORED, icon: Check, tone: "bg-emerald-400/15 text-emerald-300" },
                  { title: "What we never touch", items: NEVER, icon: X, tone: "bg-rose-400/15 text-rose-300" },
                ].map(({ title, items, icon: Icon, tone }) => (
                  <div key={title} className="landing-reveal rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-md sm:p-7">
                    <h3 className="font-semibold tracking-tight">{title}</h3>
                    <ul className="mt-5 space-y-3">
                      {items.map((t) => (
                        <li key={t} className="flex items-start gap-3 text-reading text-white/75">
                          <span className={cn("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full", tone)}>
                            <Icon className="h-3 w-3" strokeWidth={2.5} aria-hidden />
                          </span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Link href="/privacy" className="landing-reveal mt-10 inline-flex items-center gap-1.5 text-sm text-white/75 underline-offset-4 hover:text-white hover:underline">
                Read the privacy policy <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto grid max-w-6xl scroll-mt-24 gap-10 px-6 pt-24 sm:pt-32 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
          <div className="landing-reveal">
            <Eyebrow n="06">FAQ</Eyebrow>
            <h2 className="type-title mt-3">Questions, answered.</h2>
            <p className="type-lead mt-4">The short version: you choose what to save, it stays private, and you can take it with you.</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="group mt-8 flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-border-strong">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2">
                <Mail className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">Still have a question?</span>
                <span className="block truncate text-ui text-muted">{CONTACT_EMAIL}</span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </a>
          </div>
          <div className="landing-reveal divide-y divide-border border-y border-border">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="landing-faq group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-medium tracking-tight [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="h-4 w-4 shrink-0 text-faint transition-transform duration-300 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="pb-5 pr-8 text-reading text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 py-24 sm:px-6 sm:py-32">
          <div className="landing-reveal relative mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-border bg-surface px-6 py-20 text-center shadow-[0_30px_80px_-40px_rgb(16_16_20/0.35)] sm:py-24">
            <div aria-hidden className="landing-drift pointer-events-none absolute inset-0 bg-[url(/landing/aurora.svg)] bg-cover bg-center opacity-50 [mask-image:radial-gradient(70%_70%_at_50%_100%,black,transparent)] dark:opacity-25" />
            <div className="relative">
              <h2 className="type-title mx-auto max-w-3xl">Start keeping the good stuff.</h2>
              <p className="type-lead mx-auto mt-5 max-w-lg">It takes a minute to sign up, with any email address. No credit card.</p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/signup" className={cn(buttonClasses("primary", "lg"), "group rounded-full px-7")}>
                  Create your library
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <a href="#how" className={cn(buttonClasses("outline", "lg"), "rounded-full px-6")}>See how it works</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-6 py-14 sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
          <div className="col-span-2 sm:col-span-1">
            <Brand />
            <p className="mt-3 max-w-xs text-sm text-muted">{APP_TAGLINE} A private library for the links you mean to come back to.</p>
          </div>
          <nav aria-label="Product">
            <p className="type-overline">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {[["How it works", "#how"], ["Use cases", "#use-cases"], ["Sharing", "#sharing"], ["FAQ", "#faq"]].map(([label, href]) => (
                <li key={href}><a href={href} className="transition-colors hover:text-fg">{label}</a></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Company">
            <p className="type-overline">Company</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link href="/privacy" className="transition-colors hover:text-fg">Privacy</Link></li>
              <li><a href={`mailto:${CONTACT_EMAIL}`} className="transition-colors hover:text-fg">Contact</a></li>
              <li><Link href="/login" className="transition-colors hover:text-fg">Sign in</Link></li>
              <li><Link href="/signup" className="transition-colors hover:text-fg">Create an account</Link></li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-border">
          <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-faint">© {new Date().getFullYear()} {APP_NAME}. Not affiliated with or endorsed by LinkedIn.</p>
        </div>
      </footer>
    </div>
  );
}
