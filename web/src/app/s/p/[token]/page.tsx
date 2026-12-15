import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { PageRender } from "@/components/page-render";
import { SheetReadOnly } from "@/components/app/sheet-editor";
import { CalendarView } from "@/components/app/calendar-editor";
import { parseSheet } from "@/lib/sheets";
import { parseCalendar } from "@/lib/calendar";
import { buttonClasses } from "@/components/ui/button";
import { getPublicPage } from "@/server/pages";
import { getSessionUser } from "@/server/auth";
import { outline } from "@/lib/pages";
import { APP_NAME } from "@/lib/site";
import { formatDate } from "@/lib/utils";

// Shared links are secret: keep them out of search engines and Referer headers.
const PRIVATE_PAGE = { robots: { index: false, follow: false }, referrer: "no-referrer" } satisfies Metadata;

export async function generateMetadata({ params }: PageProps<"/s/p/[token]">): Promise<Metadata> {
  const { token } = await params;
  const data = await getPublicPage(token);
  return { ...PRIVATE_PAGE, title: data ? data.title || "Untitled" : "Shared page" };
}

export default async function PublicPage({ params }: PageProps<"/s/p/[token]">) {
  const { token } = await params;
  const [data, user] = await Promise.all([getPublicPage(token), getSessionUser()]);
  const toc = data && data.kind === "doc" ? outline(data.content) : [];
  const wide = data && data.kind !== "doc";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-10 flex items-center justify-between gap-4">
        <Brand href={user ? "/dashboard" : "/"} />
        <Link href={user ? "/dashboard" : "/signup"} className={buttonClasses("outline", "sm")}>
          {user ? "Your library" : `Try ${APP_NAME}`}
        </Link>
      </header>
      {data ? (
        <div className="flex gap-10">
          <main className={wide ? "min-w-0 flex-1" : "mx-auto min-w-0 max-w-3xl flex-1"}>
            {data.icon && <p className="mb-2 text-4xl leading-none">{data.icon}</p>}
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{data.title || "Untitled"}</h1>
            <p className="mt-2 text-xs text-faint">
              Shared by {data.owner_name}
              {data.updated_at && ` · Updated ${formatDate(data.updated_at)}`}
            </p>
            <div className="mt-8">
              {data.kind === "sheet" ? (
                <SheetReadOnly sheet={parseSheet(data.raw)} />
              ) : data.kind === "calendar" ? (
                <CalendarView calendar={parseCalendar(data.raw)} />
              ) : (
                <PageRender blocks={data.content} items={data.items} />
              )}
            </div>
          </main>
          {toc.length > 1 && (
            <aside className="sticky top-6 hidden h-fit w-52 shrink-0 xl:block" aria-label="On this page">
              <p className="type-overline mb-2">On this page</p>
              <ul className="space-y-1 border-l border-border">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#b-${h.id}`} className={`block truncate py-0.5 text-ui text-muted hover:text-fg ${h.level === 1 ? "pl-3" : h.level === 2 ? "pl-6" : "pl-9 text-xs"}`}>
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      ) : (
        <main className="flex min-h-[50dvh] flex-col items-center justify-center text-center">
          <h1 className="type-h1">This link doesn&apos;t work</h1>
          <p className="mt-1.5 max-w-sm text-sm text-muted">The owner may have turned off sharing or created a new link. Ask them for the current one.</p>
        </main>
      )}
      <footer className="mt-16 text-center text-xs text-faint">Read-only page shared from {APP_NAME}.</footer>
    </div>
  );
}
