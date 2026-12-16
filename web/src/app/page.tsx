import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, Check, Link2, Mail, Plus, UserPlus, Users, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { SourceIcon } from "@/components/app/source-badge";
import { buttonClasses } from "@/components/ui/button";
import { DemoLibrary } from "@/components/landing/demo-library";
import { HowItWorks } from "@/components/landing/how-it-works";
import { HowToUse } from "@/components/landing/how-to-use";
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
  { q: "How is this different from LinkedIn's Saved list?", a: "LinkedIn's Saved list has no folders, notes or search. In Postshelf every item gets your own title and notes, sits in collections with tags, and comes back with full-text search. It also keeps links from anywhere else, not just LinkedIn." },
  { q: "What can I save?", a: "Any link: LinkedIn posts, articles and blogs, research papers, GitHub repositories and YouTube videos. Each one is labelled by its source automatically, so you can filter by it later." },
  { q: "How do I save something?", a: "In Chrome, Edge or Brave, install the extension and right-click any link → Save to Postshelf. In Safari, Firefox or on iPhone, use the Save to Postshelf bookmark from Settings. Or paste a link in the app: press N anywhere. See “How to use” above for the steps." },
  { q: "Does Postshelf read my LinkedIn account or posts?", a: "No. You choose what to save. We keep the link, plus the title, notes and tags you write. We never ask for your LinkedIn login, never touch your cookies and never scrape pages." },
  { q: "What happens if the original post is deleted?", a: "Postshelf keeps the link, not a copy of the post, so a deleted post can't be opened any more. Your title, notes and tags stay in your library." },
  { q: "What can I share, and with whom?", a: "Any collection: with a read-only link that anyone can open without an account, or with specific people by email. For a team, create a workspace with its own library, roles and discussions. Your private notes are never shared." },
  { q: "Do I have to sign in every time?", a: "No. You stay signed in on that browser until you sign out. Forgot your password? Sign in with a code we email you instead." },
  { q: "Is it free?", a: "Yes. Postshelf is free to use, with no credit card." },
  { q: "Can I get my data out, or delete it?", a: "Export your whole library as CSV or JSON at any time. Deleting your account removes it and all of its data." },
];

const STORED = ["The link you save (for non-LinkedIn links, also its public title, description and image link)", "The notes, tags and collections you create", "Who you share a collection or workspace with", "Your name and email address, to sign you in"];
const NEVER = ["The text of LinkedIn posts", "Your LinkedIn password or cookies", "LinkedIn's private APIs", "Trackers, ads or selling your data"];

export default async function LandingPage({ searchParams }: PageProps<"/">) {
  const { account } = await searchParams;
  const words = APP_TAGLINE.split(" ");

  return (
    <div className="landing relative min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 px-3 pt-2.5 sm:px-6 sm:pt-3">
        <div className="landing-header mx-auto grid h-12 max-w-7xl grid-cols-[1fr_auto] items-center rounded-full border border-border/80 bg-surface/70 pl-3.5 pr-1.5 shadow-[0_1px_2px_rgb(16_16_20/0.04),0_8px_24px_-12px_rgb(16_16_20/0.12)] backdrop-blur-xl lg:grid-cols-[1fr_auto_1fr] sm:pl-4">
          <Brand />
          <nav aria-label="Page sections" className="hidden items-center gap-1 lg:flex">
            {[["How it works", "#how"], ["How to use", "#guide"], ["Use cases", "#use-cases"], ["Sharing", "#sharing"], ["Features", "#features"], ["FAQ", "#faq"]].map(([label, href]) => (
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
        <section className="relative px-6 pb-24 pt-16 sm:pb-32 sm:pt-28">
          <div aria-hidden className="landing-drift pointer-events-none absolute inset-x-0 -top-24 -z-10 mx-auto h-[760px] max-w-[1400px] bg-[url(/landing/aurora.svg)] bg-cover bg-center opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)] dark:opacity-30" />
          <div className="mx-auto max-w-4xl text-center">
            <a href="#sharing" className="landing-rise group mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 py-1 pl-1 pr-3 text-xs text-muted shadow-sm backdrop-blur transition-colors hover:border-border-strong hover:text-fg">
              <span className="rounded-full bg-fg px-2 py-0.5 text-[11px] font-medium text-bg">New</span>
              <span className="sm:hidden">Share a collection</span>
              <span className="hidden sm:inline">Share a whole collection with one link</span>
              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </a>
            <h1 className="type-display mx-auto max-w-3xl">
              {words.map((w, i) => (
                <Fragment key={i}>
                  <span className="landing-word" style={{ animationDelay: `${120 + i * 70}ms` }}>{w}</span>{" "}
                </Fragment>
              ))}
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

        {/* Live demo, just below the first screen */}
        <section aria-labelledby="demo-heading" className="px-6 pt-20 sm:pt-24">
          <div className="landing-reveal mx-auto mb-10 max-w-2xl text-center">
            <h2 id="demo-heading" className="type-title">Try it right here.</h2>
            <p className="type-lead mx-auto mt-4 max-w-xl text-balance">A sample library to play with. Paste a link, search, filter and pin. Nothing is saved.</p>
          </div>
          <div className="landing-reveal mx-auto max-w-6xl">
            <DemoLibrary />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-28">
          <div className="landing-reveal max-w-2xl">
            <h2 className="type-title">Three steps from “I’ll read this later” to actually finding it.</h2>
          </div>
          <div className="landing-reveal mt-14">
            <HowItWorks />
          </div>
        </section>

        {/* How to use */}
        <section id="guide" className="scroll-mt-24 border-t border-border bg-surface/40 px-6 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="landing-reveal max-w-2xl">
              <h2 className="type-title">How to use Postshelf.</h2>
              <p className="mt-4 text-reading text-muted">Set up a way to save in two minutes, then let collections, tags and search do the remembering.</p>
            </div>
            <div className="landing-reveal mt-12">
              <HowToUse />
            </div>
          </div>
        </section>

        {/* Use cases */}
        <section id="use-cases" className="scroll-mt-24 border-y border-border bg-surface/40 px-6 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="landing-reveal mx-auto mb-12 max-w-2xl text-center">
              <h2 className="type-title">One library for everything you mean to come back to.</h2>
              <p className="type-lead mx-auto mt-4 max-w-xl text-balance">Whatever you’re into, the good stuff you find online ends up in one place, with your notes.</p>
            </div>
            <UseCases />
          </div>
        </section>

        {/* Sharing */}
        <section id="sharing" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-28">
          <div className="landing-reveal max-w-3xl">
            <h2 className="type-title">Share what&apos;s worth sharing. Keep the rest private.</h2>
            <p className="type-lead mt-4 max-w-2xl">
              Your library stays yours. Open up exactly the parts you choose: one collection for anyone with a link, specific people by email, or a whole team in a shared workspace.
            </p>
          </div>
          <div className="landing-reveal mt-12">
            <ShareDemo />
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              { icon: Link2, title: "A link anyone can open", text: "Turn on a read-only link for a collection. No account needed to view it, and turning it off stops it working at once." },
              { icon: UserPlus, title: "Invite people by email", text: "Give specific people access to a collection. They see links, titles and tags, never your private notes." },
              { icon: Users, title: "Workspaces for teams", text: "A shared library with admins, editors and viewers, team notes and a discussion on every item." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="landing-reveal rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
                <p className="mt-1.5 text-reading text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 border-t border-border bg-surface/40 px-6 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="landing-reveal max-w-3xl">
              <h2 className="type-title">A library that remembers why you saved it.</h2>
              <p className="type-lead mt-4 max-w-2xl">Everything you need to keep ideas, and nothing that gets in the way.</p>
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
              <h2 className="landing-reveal type-title max-w-3xl">We keep the link, not the post.</h2>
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
            <h2 className="type-title">Questions, answered.</h2>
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
              <p className="type-lead mx-auto mt-5 max-w-lg text-balance">It takes a minute to sign up, with any email address. No credit card.</p>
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

      <footer className="dark bg-bg text-fg">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-6 py-14 sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
          <div className="col-span-2 sm:col-span-1">
            <Brand />
            <p className="mt-3 max-w-xs text-sm text-muted">{APP_TAGLINE} A private library for the links you mean to come back to.</p>
          </div>
          <nav aria-label="Product">
            <p className="type-overline">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {[["How it works", "#how"], ["How to use", "#guide"], ["Use cases", "#use-cases"], ["Sharing", "#sharing"], ["Features", "#features"], ["FAQ", "#faq"]].map(([label, href]) => (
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
          <p className="mx-auto max-w-6xl px-6 py-5 text-center text-xs text-faint">© {new Date().getFullYear()} {APP_NAME}</p>
        </div>
      </footer>
    </div>
  );
}
