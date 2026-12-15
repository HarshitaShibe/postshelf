import { Fragment } from "react";
import { ArrowUpRight, Check, Info } from "lucide-react";
import { listNumbers, parseInline, safeHref, type Block } from "@/lib/pages";
import { cn } from "@/lib/utils";

type Items = Record<string, { title: string | null; url: string; author_name: string | null }>;

/** Inline formatting as React elements: never HTML strings. */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((t, i) => {
        switch (t.kind) {
          case "bold": return <strong key={i} className="font-semibold">{t.text}</strong>;
          case "italic": return <em key={i}>{t.text}</em>;
          case "code": return <code key={i} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[0.9em]">{t.text}</code>;
          case "strike": return <s key={i} className="text-muted">{t.text}</s>;
          case "link":
            return (
              <a key={i} href={t.href} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--accent)] underline underline-offset-2 hover:opacity-80">
                {t.text}
              </a>
            );
          default: return <Fragment key={i}>{t.text}</Fragment>;
        }
      })}
    </>
  );
}

export function ItemCard({ item, note }: { item: Items[string] | undefined; note?: string }) {
  if (!item) {
    return <div className="rounded-xl border border-dashed border-border px-4 py-3 text-ui text-faint">This saved item isn&apos;t available.</div>;
  }
  const href = safeHref(item.url);
  let host = "";
  try {
    host = new URL(item.url).hostname.replace(/^www\./, "");
  } catch {}
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3 shadow-sm">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block truncate font-medium group-hover:underline">{item.title || host || item.url}</span>
            <span className="block truncate text-xs text-faint">{[item.author_name, host].filter(Boolean).join(" · ")}</span>
          </span>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden />
        </a>
      ) : (
        <span className="font-medium">{item.title || item.url}</span>
      )}
      {note && <p className="mt-2 border-t border-border pt-2 text-ui text-muted"><InlineText text={note} /></p>}
    </div>
  );
}

export const BLOCK_TEXT_CLASS: Record<Block["type"], string> = {
  p: "text-reading leading-relaxed",
  h1: "text-2xl font-semibold tracking-tight",
  h2: "text-xl font-semibold tracking-tight",
  h3: "text-lg font-semibold",
  bullet: "text-reading leading-relaxed",
  number: "text-reading leading-relaxed",
  todo: "text-reading leading-relaxed",
  quote: "text-reading italic leading-relaxed text-muted",
  callout: "text-reading leading-relaxed",
  code: "font-mono text-sm leading-relaxed",
  divider: "",
  item: "text-ui",
};

export const BLOCK_SPACING: Record<Block["type"], string> = {
  p: "mt-2",
  h1: "mt-8",
  h2: "mt-6",
  h3: "mt-4",
  bullet: "mt-1",
  number: "mt-1",
  todo: "mt-1",
  quote: "mt-3",
  callout: "mt-3",
  code: "mt-3",
  divider: "mt-4",
  item: "mt-2",
};

/** A whole page, read-only. Headings get ids so the outline can link to them. */
export function PageRender({ blocks, items }: { blocks: Block[]; items: Items }) {
  const nums = listNumbers(blocks);
  return (
    <div className="[&>*:first-child]:mt-0">
      {blocks.map((b) => {
        const cls = cn(BLOCK_SPACING[b.type], BLOCK_TEXT_CLASS[b.type]);
        switch (b.type) {
          case "h1": return <h2 key={b.id} id={`b-${b.id}`} className={cn(cls, "scroll-mt-20")}><InlineText text={b.text} /></h2>;
          case "h2": return <h3 key={b.id} id={`b-${b.id}`} className={cn(cls, "scroll-mt-20")}><InlineText text={b.text} /></h3>;
          case "h3": return <h4 key={b.id} id={`b-${b.id}`} className={cn(cls, "scroll-mt-20")}><InlineText text={b.text} /></h4>;
          case "bullet":
            return <div key={b.id} className={cn(cls, "flex gap-2.5")}><span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-fg/70" /><span className="min-w-0 whitespace-pre-wrap"><InlineText text={b.text} /></span></div>;
          case "number":
            return <div key={b.id} className={cn(cls, "flex gap-2")}><span className="min-w-5 shrink-0 text-right tabular-nums text-muted">{nums.get(b.id)}.</span><span className="min-w-0 whitespace-pre-wrap"><InlineText text={b.text} /></span></div>;
          case "todo":
            return (
              <div key={b.id} className={cn(cls, "flex gap-2.5")}>
                <span aria-hidden className={cn("mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border", b.checked ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-border-strong")}>
                  {b.checked && <Check className="h-3 w-3" />}
                </span>
                <span className={cn("min-w-0 whitespace-pre-wrap", b.checked && "text-muted line-through")}>
                  <span className="sr-only">{b.checked ? "Done: " : "To do: "}</span>
                  <InlineText text={b.text} />
                </span>
              </div>
            );
          case "quote": return <blockquote key={b.id} className={cn(cls, "whitespace-pre-wrap border-l-2 border-border-strong pl-4")}><InlineText text={b.text} /></blockquote>;
          case "callout":
            return <div key={b.id} className={cn(cls, "flex gap-2.5 whitespace-pre-wrap rounded-xl bg-[var(--accent-soft)] px-4 py-3")}><Info className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden /><span className="min-w-0"><InlineText text={b.text} /></span></div>;
          case "code": return <pre key={b.id} className={cn(cls, "overflow-x-auto rounded-xl bg-surface-2 px-4 py-3")}><code>{b.text}</code></pre>;
          case "divider": return <hr key={b.id} className={cn(cls, "border-border")} />;
          case "item": return <div key={b.id} className={cls}><ItemCard item={b.postId ? items[b.postId] : undefined} note={b.text} /></div>;
          default: return b.text.trim() ? <p key={b.id} className={cn(cls, "whitespace-pre-wrap")}><InlineText text={b.text} /></p> : <div key={b.id} className={cn(cls, "h-4")} />;
        }
      })}
    </div>
  );
}
