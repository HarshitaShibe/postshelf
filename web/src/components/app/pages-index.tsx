"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { createPage } from "@/lib/actions/pages";
import { PAGE_TEMPLATES } from "@/lib/pages";
import type { PageSummary } from "@/server/pages";
import { cn, timeAgo } from "@/lib/utils";

export function PagesIndex({ pages, canEdit }: { pages: PageSummary[]; canEdit: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState<string | null>(null);
  const [q, setQ] = useState("");

  async function create(templateId: string) {
    if (creating) return;
    setCreating(templateId);
    const res = await createPage(templateId);
    if (!res.ok) {
      setCreating(null);
      return void toast.error(res.error);
    }
    router.push(`/pages/${res.data.id}`);
  }

  const shown = q.trim() ? pages.filter((p) => (p.title || "Untitled").toLowerCase().includes(q.trim().toLowerCase())) : pages;

  return (
    <div className="space-y-10">
      {canEdit && (
        <section aria-labelledby="templates-heading">
          <h2 id="templates-heading" className="type-overline mb-3">Start a page</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PAGE_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => create(t.id)}
                disabled={creating !== null}
                className={cn(
                  "group flex flex-col items-start rounded-xl border border-border bg-surface p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md disabled:opacity-60",
                  t.id === "blank" && "border-dashed",
                )}
              >
                <span className="flex w-full items-center justify-between text-2xl leading-none">
                  {t.icon}
                  {creating === t.id && <Loader2 className="h-4 w-4 animate-spin text-faint" aria-hidden />}
                </span>
                <span className="mt-3 font-medium">{t.name}</span>
                <span className="mt-0.5 text-ui text-muted">{t.description}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="your-pages-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="your-pages-heading" className="type-overline">
            {pages.length ? `${pages.length} ${pages.length === 1 ? "page" : "pages"}` : "Pages"}
          </h2>
          {pages.length > 6 && (
            <label className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-faint" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Find a page"
                aria-label="Find a page"
                className="h-8 w-56 rounded-lg border border-border bg-surface pl-8 pr-3 text-ui outline-none focus:border-border-strong"
              />
            </label>
          )}
        </div>
        {pages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-ui text-muted">
            {canEdit ? "No pages yet. Pick a template above to start one." : "No pages in this workspace yet."}
          </p>
        ) : shown.length === 0 ? (
          <p className="px-1 text-ui text-muted">No page matches “{q}”.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {shown.map((p) => (
              <li key={p.id}>
                <Link href={`/pages/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className="w-6 text-center text-lg leading-none">{p.icon ?? "📄"}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{p.title || "Untitled"}</span>
                  {p.shared && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-micro font-medium text-[var(--accent)]">
                      <Globe className="h-3 w-3" aria-hidden /> Shared
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-faint">Edited {timeAgo(p.updated_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
