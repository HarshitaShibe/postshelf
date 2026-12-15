"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  CopyPlus,
  Download,
  GripVertical,
  Info,
  Loader2,
  MoreHorizontal,
  Search,
  Share2,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ItemCard, PageRender, BLOCK_SPACING, BLOCK_TEXT_CLASS } from "@/components/page-render";
import { PageShareDialog } from "@/components/app/page-share-dialog";
import { deletePage, duplicatePage, findItemsForPage, savePage } from "@/lib/actions/pages";
import {
  BLOCK_LABELS,
  BLOCK_TYPES,
  block,
  blocksFromText,
  listNumbers,
  MAX_BLOCKS,
  outline,
  shortcutFor,
  stats,
  toMarkdown,
  type Block,
  type BlockType,
} from "@/lib/pages";
import { cn } from "@/lib/utils";

type Items = Record<string, { title: string | null; url: string; author_name: string | null }>;
type SaveState = "saved" | "dirty" | "saving" | "error";

const ICONS = ["📄", "📝", "🔬", "📚", "🗓️", "🎯", "🔁", "💡", "📌", "🚀", "🧠", "✅", "📊", "🗂️", "✍️", "🌱"];
const LIST_TYPES: BlockType[] = ["bullet", "number", "todo"];
const TEXT_TYPES = BLOCK_TYPES.filter((t) => t !== "divider" && t !== "item");

export interface PageEditorProps {
  id: string;
  initialTitle: string;
  initialIcon: string | null;
  initialBlocks: Block[];
  initialItems: Items;
  updatedAt: string;
  canEdit: boolean;
  canShare: boolean;
  shared: boolean;
  spaceName: string | null;
}

export function PageEditor(props: PageEditorProps) {
  const { id, canEdit, canShare } = props;
  const router = useRouter();
  const [title, setTitle] = useState(props.initialTitle);
  const [icon, setIcon] = useState(props.initialIcon);
  const [blocks, setBlocks] = useState<Block[]>(() => (props.initialBlocks.length ? props.initialBlocks : [block("p")]));
  const [items, setItems] = useState<Items>(props.initialItems);
  const [save, setSave] = useState<SaveState>("saved");
  const [savedAt, setSavedAt] = useState(props.updatedAt);
  const [shared, setShared] = useState(props.shared);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [iconOpen, setIconOpen] = useState(false);

  // ---- autosave -----------------------------------------------------------
  const latest = useRef({ title, icon, blocks });
  useLayoutEffect(() => {
    latest.current = { title, icon, blocks };
  }, [title, icon, blocks]);
  const version = useRef(0);
  const savedVersion = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef(false);
  const again = useRef<() => void>(() => {});

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inflight.current || savedVersion.current === version.current) return;
    inflight.current = true;
    const v = version.current;
    setSave("saving");
    const { title: t, icon: ic, blocks: bs } = latest.current;
    const res = await savePage(id, "doc", { title: t.trim(), icon: ic, content: bs });
    inflight.current = false;
    if (res.ok) {
      savedVersion.current = v;
      setSavedAt(res.data.updated_at);
      if (version.current === v) setSave("saved");
      else again.current();
    } else {
      setSave("error");
      toast.error(res.error);
    }
  }, [id]);

  useEffect(() => {
    again.current = () => void flush();
  }, [flush]);

  const touch = useCallback(() => {
    version.current++;
    setSave("dirty");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (savedVersion.current !== version.current) {
        void flush();
        e.preventDefault();
      }
    };
    const hide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [flush]);

  // ---- focus management ---------------------------------------------------
  // Block elements by id (a stable map, not render state).
  const [nodes] = useState(() => new Map<string, HTMLTextAreaElement | HTMLElement>());
  const pendingFocus = useRef<{ id: string; at: number | "end" } | null>(null);
  const [, setFocusTick] = useState(0);
  const focusBlock = (bid: string, at: number | "end" = "end") => {
    pendingFocus.current = { id: bid, at };
    setFocusTick((t) => t + 1);
  };
  useLayoutEffect(() => {
    const f = pendingFocus.current;
    if (!f) return;
    pendingFocus.current = null;
    const el = nodes.get(f.id);
    if (!el) return;
    el.focus();
    if (el instanceof HTMLTextAreaElement) {
      const pos = f.at === "end" ? el.value.length : Math.min(f.at, el.value.length);
      el.setSelectionRange(pos, pos);
    }
  });

  // ---- block operations ---------------------------------------------------
  const update = (next: Block[] | ((b: Block[]) => Block[])) => {
    setBlocks((prev) => {
      const out = typeof next === "function" ? next(prev) : next;
      return out.length ? out.slice(0, MAX_BLOCKS) : [block("p")];
    });
    touch();
  };
  const patch = (bid: string, p: Partial<Block>) => update((bs) => bs.map((b) => (b.id === bid ? { ...b, ...p } : b)));
  const insertAfter = (bid: string, nb: Block | Block[]) =>
    update((bs) => {
      const i = bs.findIndex((b) => b.id === bid);
      const add = Array.isArray(nb) ? nb : [nb];
      return [...bs.slice(0, i + 1), ...add, ...bs.slice(i + 1)];
    });
  const remove = (bid: string) => update((bs) => bs.filter((b) => b.id !== bid));
  const move = (bid: string, dir: -1 | 1) =>
    update((bs) => {
      const i = bs.findIndex((b) => b.id === bid);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= bs.length) return bs;
      const out = [...bs];
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    });

  function setType(b: Block, type: BlockType) {
    if (type === "divider") {
      const next = block("p");
      update((bs) => bs.flatMap((x) => (x.id === b.id ? [{ ...x, type: "divider" as const, text: "" }, next] : [x])));
      focusBlock(next.id);
      return;
    }
    patch(b.id, { type, text: type === "item" ? "" : b.text, checked: type === "todo" ? false : undefined, postId: type === "item" ? undefined : b.postId });
    focusBlock(b.id);
  }

  function deleteWithUndo(b: Block) {
    const before = blocks;
    const i = blocks.findIndex((x) => x.id === b.id);
    remove(b.id);
    const neighbour = blocks[i - 1] ?? blocks[i + 1];
    if (neighbour) focusBlock(neighbour.id);
    toast("Block deleted", { action: { label: "Undo", onClick: () => update(before) } });
  }

  // ---- keyboard -----------------------------------------------------------
  const [slash, setSlash] = useState<{ id: string; index: number } | null>(null);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>, b: Block, i: number) {
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    const mod = e.metaKey || e.ctrlKey;

    // Slash menu navigation.
    if (slash?.id === b.id) {
      const options = slashOptions(b.text);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = options.length || 1;
        setSlash({ id: b.id, index: (slash.index + (e.key === "ArrowDown" ? 1 : n - 1)) % n });
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && options.length) {
        e.preventDefault();
        setSlash(null);
        setType({ ...b, text: "" }, options[Math.min(slash.index, options.length - 1)]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setSlash(null);
        return;
      }
    }

    if (mod && (e.key === "b" || e.key === "i")) {
      e.preventDefault();
      const mark = e.key === "b" ? "**" : "*";
      const s = el.selectionStart;
      const en = el.selectionEnd;
      const text = b.text.slice(0, s) + mark + b.text.slice(s, en) + mark + b.text.slice(en);
      patch(b.id, { text });
      focusBlock(b.id, en + mark.length * (s === en ? 1 : 2));
      return;
    }
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(b.id, e.key === "ArrowUp" ? -1 : 1);
      focusBlock(b.id, el.selectionStart);
      return;
    }

    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      if (b.type === "code" && !mod) return; // newline inside code; Ctrl/Cmd+Enter leaves it
      e.preventDefault();
      if (LIST_TYPES.includes(b.type) && !b.text.trim()) {
        patch(b.id, { type: "p", checked: undefined });
        focusBlock(b.id, 0);
        return;
      }
      const s = el.selectionStart;
      const keepType = LIST_TYPES.includes(b.type) ? b.type : "p";
      const next = block(keepType, b.text.slice(s), keepType === "todo" ? { checked: false } : {});
      update((bs) => {
        const out = bs.map((x) => (x.id === b.id ? { ...x, text: b.text.slice(0, s) } : x));
        const at = out.findIndex((x) => x.id === b.id);
        return [...out.slice(0, at + 1), next, ...out.slice(at + 1)];
      });
      focusBlock(next.id, 0);
      return;
    }

    if (e.key === "Backspace" && atStart) {
      if (b.type !== "p") {
        e.preventDefault();
        patch(b.id, { type: "p", checked: undefined });
        focusBlock(b.id, 0);
        return;
      }
      const prev = blocks[i - 1];
      if (!prev) return;
      e.preventDefault();
      if (prev.type === "divider" || prev.type === "item") {
        if (prev.type === "divider") remove(prev.id);
        else if (!b.text) {
          remove(b.id);
          focusBlock(prev.id);
        } else focusBlock(prev.id);
        return;
      }
      const join = prev.text.length;
      update((bs) => bs.filter((x) => x.id !== b.id).map((x) => (x.id === prev.id ? { ...x, text: x.text + b.text } : x)));
      focusBlock(prev.id, join);
      return;
    }

    if (e.key === "ArrowUp" && !b.text.slice(0, el.selectionStart).includes("\n") && i > 0) {
      e.preventDefault();
      focusBlock(blocks[i - 1].id, Math.min(el.selectionStart, blocks[i - 1].text.length));
      return;
    }
    if (e.key === "ArrowDown" && !b.text.slice(el.selectionEnd).includes("\n") && i < blocks.length - 1) {
      e.preventDefault();
      focusBlock(blocks[i + 1].id, Math.min(el.selectionStart, blocks[i + 1].text.length));
    }
  }

  function onChange(b: Block, text: string) {
    if (b.type === "p" && text === "@") {
      patch(b.id, { type: "item", text: "", postId: undefined });
      focusBlock(b.id);
      return;
    }
    // A shortcut only matches when it is the whole text, so it never fires mid-sentence.
    if (b.type !== "code") {
      const sc = shortcutFor(text);
      if (sc && b.type !== sc.type) {
        if (sc.type === "divider") setType({ ...b, text: "" }, "divider");
        else {
          patch(b.id, { type: sc.type, text: "", checked: sc.type === "todo" ? Boolean(sc.checked) : undefined });
          focusBlock(b.id, 0); // the block's element may be rebuilt for its new type
        }
        return;
      }
    }
    patch(b.id, { text });
    if (b.type === "p" && /^\/[a-z0-9 -]{0,20}$/i.test(text)) setSlash((s) => (s?.id === b.id ? { id: b.id, index: 0 } : { id: b.id, index: 0 }));
    else if (slash?.id === b.id) setSlash(null);
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>, b: Block) {
    const text = e.clipboardData.getData("text/plain");
    if (b.type === "code" || !text.includes("\n")) return;
    e.preventDefault();
    const pasted = blocksFromText(text);
    if (!pasted.length) return;
    if (!b.text.trim() && b.type === "p") {
      update((bs) => bs.flatMap((x) => (x.id === b.id ? pasted : [x])));
    } else insertAfter(b.id, pasted);
    focusBlock(pasted[pasted.length - 1].id);
  }

  // ---- derived ------------------------------------------------------------
  const nums = useMemo(() => listNumbers(blocks), [blocks]);
  const toc = useMemo(() => outline(blocks), [blocks]);
  const st = useMemo(() => stats(blocks), [blocks]);
  const markdown = () => toMarkdown(title, blocks, items);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown());
      toast.success("Copied as Markdown");
    } catch {
      toast.error("Couldn't copy. Use Download instead.");
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "page").replace(/[^\w\- ]+/g, "").slice(0, 80) || "page"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function duplicate() {
    await flush();
    const res = await duplicatePage(id);
    if (!res.ok) return void toast.error(res.error);
    toast.success(res.message);
    router.push(`/pages/${res.data.id}`);
  }
  async function onDelete() {
    setDeleting(true);
    const res = await deletePage(id);
    setDeleting(false);
    if (!res.ok) return void toast.error(res.error);
    version.current = savedVersion.current; // nothing left to save
    toast.success(res.message);
    router.push("/pages");
  }

  const scrollTo = (bid: string) => {
    const el = nodes.get(bid) ?? document.getElementById(`b-${bid}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (canEdit) focusBlock(bid);
  };

  // ---- render -------------------------------------------------------------
  return (
    <div className="mx-auto flex max-w-6xl gap-10">
      <div className="min-w-0 flex-1">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link href="/pages" className="inline-flex items-center gap-1.5 text-ui text-muted hover:text-fg">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Pages
          </Link>
          <div className="flex items-center gap-2">
            {canEdit && <SaveIndicator state={save} savedAt={savedAt} onRetry={() => void flush()} />}
            {canShare && (
              <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
                <Share2 className="h-4 w-4" aria-hidden /> {shared ? "Shared" : "Share"}
              </Button>
            )}
            <div className="relative">
              <Button variant="ghost" size="icon-sm" aria-label="More page actions" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {menuOpen && (
                <Menu onClose={() => setMenuOpen(false)} className="right-0 top-9 w-52">
                  <MenuItem icon={<Copy className="h-4 w-4" />} onClick={copyMarkdown}>Copy as Markdown</MenuItem>
                  <MenuItem icon={<Download className="h-4 w-4" />} onClick={download}>Download .md</MenuItem>
                  {canEdit && <MenuItem icon={<CopyPlus className="h-4 w-4" />} onClick={duplicate}>Duplicate</MenuItem>}
                  {canEdit && <MenuItem icon={<Trash2 className="h-4 w-4" />} danger onClick={() => setDeleteOpen(true)}>Delete page</MenuItem>}
                </Menu>
              )}
            </div>
          </div>
        </div>

        <article className="mx-auto max-w-3xl pb-40">
          <div className="relative mb-2">
            {canEdit ? (
              <button
                type="button"
                onClick={() => setIconOpen((o) => !o)}
                aria-label={icon ? "Change icon" : "Add icon"}
                className={cn("rounded-lg text-4xl leading-none transition hover:bg-surface-2", icon ? "p-1" : "px-2 py-1 text-ui text-faint")}
              >
                {icon ?? "+ Add icon"}
              </button>
            ) : (
              icon && <span className="text-4xl leading-none">{icon}</span>
            )}
            {iconOpen && (
              <Menu onClose={() => setIconOpen(false)} className="left-0 top-12 w-64 p-2">
                <div className="grid grid-cols-8 gap-1">
                  {ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      className="rounded-md p-1 text-xl hover:bg-surface-2"
                      onClick={() => {
                        setIcon(ic);
                        setIconOpen(false);
                        touch();
                      }}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
                {icon && (
                  <button type="button" className="mt-2 w-full rounded-md px-2 py-1 text-left text-ui text-muted hover:bg-surface-2" onClick={() => (setIcon(null), setIconOpen(false), touch())}>
                    Remove icon
                  </button>
                )}
              </Menu>
            )}
          </div>

          {canEdit ? (
            <AutoTextarea
              value={title}
              placeholder="Untitled"
              aria-label="Page title"
              maxLength={200}
              className="type-h1 w-full text-3xl font-semibold tracking-tight placeholder:text-faint sm:text-4xl"
              onChange={(v) => (setTitle(v.replace(/\n/g, " ")), touch())}
              onKeyDown={(e) => {
                if (e.key === "Enter" || (e.key === "ArrowDown" && blocks[0])) {
                  e.preventDefault();
                  focusBlock(blocks[0].id, 0);
                }
              }}
            />
          ) : (
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title || "Untitled"}</h1>
          )}
          <p className="mt-2 text-xs text-faint">
            {props.spaceName ? `In ${props.spaceName} · ` : ""}
            {st.words.toLocaleString()} {st.words === 1 ? "word" : "words"}
            {st.todos > 0 && ` · ${st.done}/${st.todos} to-dos done`}
          </p>

          <div className="mt-8">
            {canEdit ? (
              blocks.map((b, i) => (
                <BlockRow
                  key={b.id}
                  b={b}
                  num={nums.get(b.id)}
                  isFirst={i === 0}
                  isLast={i === blocks.length - 1}
                  item={b.postId ? items[b.postId] : undefined}
                  slashIndex={slash?.id === b.id ? slash.index : null}
                  register={(el) => (el ? nodes.set(b.id, el) : nodes.delete(b.id))}
                  onChange={(t) => onChange(b, t)}
                  onKeyDown={(e) => onKeyDown(e, b, i)}
                  onPaste={(e) => onPaste(e, b)}
                  onToggle={() => patch(b.id, { checked: !b.checked })}
                  onPickSlash={(t) => (setSlash(null), setType({ ...b, text: "" }, t))}
                  onPickItem={(it) => {
                    setItems((m) => ({ ...m, [it.id]: { title: it.title, url: it.url, author_name: it.author_name } }));
                    patch(b.id, { postId: it.id });
                    const next = block("p");
                    if (i === blocks.length - 1) insertAfter(b.id, next);
                    focusBlock(i === blocks.length - 1 ? next.id : b.id);
                  }}
                  onCancelItem={() => (patch(b.id, { type: "p", text: "" }), focusBlock(b.id))}
                  onSetType={(t) => setType(b, t)}
                  onMove={(d) => move(b.id, d)}
                  onDuplicate={() => insertAfter(b.id, { ...b, id: block("p").id })}
                  onDelete={() => deleteWithUndo(b)}
                  onAddBelow={() => {
                    const next = block("p");
                    insertAfter(b.id, next);
                    focusBlock(next.id);
                  }}
                />
              ))
            ) : (
              <PageRender blocks={blocks} items={items} />
            )}
          </div>
          {canEdit && (
            <button
              type="button"
              className="mt-4 h-24 w-full cursor-text"
              aria-label="Add a block at the end"
              onClick={() => {
                const last = blocks[blocks.length - 1];
                if (last && last.type === "p" && !last.text) return focusBlock(last.id);
                const next = block("p");
                update((bs) => [...bs, next]);
                focusBlock(next.id);
              }}
            />
          )}
          {canEdit && (
            <p className="text-xs text-faint">
              Type <Kbd>/</Kbd> for blocks, <Kbd>@</Kbd> to link a saved item, <Kbd>#</Kbd> <Kbd>##</Kbd> for headings, <Kbd>-</Kbd> lists, <Kbd>[]</Kbd> to-dos. Paste Markdown and it keeps its shape.
            </p>
          )}
        </article>
      </div>

      {toc.length > 1 && (
        <aside className="sticky top-6 hidden h-fit w-52 shrink-0 xl:block" aria-label="On this page">
          <p className="type-overline mb-2">On this page</p>
          <ul className="space-y-1 border-l border-border">
            {toc.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => scrollTo(h.id)}
                  className={cn("block w-full truncate py-0.5 text-left text-ui text-muted hover:text-fg", h.level === 1 ? "pl-3" : h.level === 2 ? "pl-6" : "pl-9 text-xs")}
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <PageShareDialog open={shareOpen} onClose={() => setShareOpen(false)} pageId={id} pageTitle={title || "Untitled"} onChange={setShared} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={onDelete}
        loading={deleting}
        title="Delete this page?"
        description="The page and its share link are deleted for everyone. Saved items it links to are not affected. This can't be undone."
        confirmLabel="Delete page"
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

function slashOptions(text: string): BlockType[] {
  const q = text.slice(1).trim().toLowerCase();
  return BLOCK_TYPES.filter((t) => !q || BLOCK_LABELS[t].label.toLowerCase().includes(q) || BLOCK_LABELS[t].keywords.includes(q));
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-border bg-surface-2 px-1 font-mono text-[0.85em]">{children}</kbd>;
}

function SaveIndicator({ state, savedAt, onRetry }: { state: SaveState; savedAt: string; onRetry: () => void }) {
  if (state === "error")
    return (
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 text-xs text-danger hover:underline">
        <TriangleAlert className="h-3.5 w-3.5" aria-hidden /> Not saved. Retry
      </button>
    );
  if (state === "saving" || state === "dirty")
    return (
      <span className="inline-flex items-center gap-1 text-xs text-faint" aria-live="polite">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Saving…
      </span>
    );
  const time = savedAt ? new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
  return (
    <span className="inline-flex items-center gap-1 text-xs text-faint" aria-live="polite" title={savedAt ? `Saved at ${time}` : undefined}>
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Saved
    </span>
  );
}

function Menu({ children, onClose, className }: { children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", down));
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [onClose]);
  return (
    <div ref={ref} role="menu" className={cn("absolute z-30 rounded-xl border border-border bg-surface p-1 shadow-lg", className)}>
      {children}
    </div>
  );
}

function MenuItem({ children, icon, onClick, danger }: { children: ReactNode; icon?: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-ui hover:bg-surface-2", danger ? "text-danger" : "text-fg")}
    >
      <span className="text-muted">{icon}</span>
      {children}
    </button>
  );
}

function AutoTextarea({
  value,
  onChange,
  className,
  register,
  ...rest
}: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & {
  value: string;
  onChange: (v: string) => void;
  register?: (el: HTMLTextAreaElement | null) => void;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={(el) => {
        ref.current = el;
        register?.(el);
      }}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn("block resize-none overflow-hidden bg-transparent outline-none", className)}
      {...rest}
    />
  );
}

function BlockRow(p: {
  b: Block;
  num?: number;
  isFirst: boolean;
  isLast: boolean;
  item?: Items[string];
  slashIndex: number | null;
  register: (el: HTMLTextAreaElement | HTMLElement | null) => void;
  onChange: (t: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste: (e: ClipboardEvent<HTMLTextAreaElement>) => void;
  onToggle: () => void;
  onPickSlash: (t: BlockType) => void;
  onPickItem: (it: { id: string; title: string | null; url: string; author_name: string | null }) => void;
  onCancelItem: () => void;
  onSetType: (t: BlockType) => void;
  onMove: (d: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddBelow: () => void;
}) {
  const { b, register } = p;
  const [handleOpen, setHandleOpen] = useState(false);
  const placeholder =
    b.type === "p" ? (p.isFirst && !b.text ? "Start writing, or type / for blocks" : "Type / for blocks, @ for a saved item") : b.type === "h1" ? "Heading" : b.type === "h2" ? "Subheading" : b.type === "h3" ? "Small heading" : b.type === "todo" ? "To-do" : b.type === "callout" ? "Something worth highlighting" : b.type === "quote" ? "Quote" : b.type === "code" ? "Code" : "List item";

  const textarea = (extra?: string) => (
    <AutoTextarea
      register={register}
      value={b.text}
      onChange={p.onChange}
      onKeyDown={p.onKeyDown}
      onPaste={p.onPaste}
      placeholder={placeholder}
      aria-label={BLOCK_LABELS[b.type].label}
      spellCheck={b.type !== "code"}
      className={cn("w-full min-w-0 placeholder:text-faint/0 focus:placeholder:text-faint", BLOCK_TEXT_CLASS[b.type], b.type === "p" && p.isFirst && "placeholder:text-faint", extra)}
    />
  );

  let body: ReactNode;
  switch (b.type) {
    case "divider":
      body = (
        <div ref={register} tabIndex={0} className="py-2 outline-none focus:ring-2 focus:ring-[var(--accent-soft)]" aria-label="Divider" onKeyDown={(e) => (e.key === "Backspace" || e.key === "Delete") && p.onDelete()}>
          <hr className="border-border" />
        </div>
      );
      break;
    case "bullet":
      body = <div className="flex gap-2.5"><span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-fg/70" />{textarea()}</div>;
      break;
    case "number":
      body = <div className="flex gap-2"><span className="min-w-5 shrink-0 text-right text-reading leading-relaxed tabular-nums text-muted">{p.num}.</span>{textarea()}</div>;
      break;
    case "todo":
      body = (
        <div className="flex gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={Boolean(b.checked)}
            aria-label={b.checked ? "Mark as not done" : "Mark as done"}
            onClick={p.onToggle}
            className={cn("mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition", b.checked ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-border-strong hover:border-fg")}
          >
            {b.checked && <Check className="h-3 w-3" />}
          </button>
          {textarea(b.checked ? "text-muted line-through" : undefined)}
        </div>
      );
      break;
    case "quote":
      body = <div className="border-l-2 border-border-strong pl-4">{textarea()}</div>;
      break;
    case "callout":
      body = <div className="flex gap-2.5 rounded-xl bg-[var(--accent-soft)] px-4 py-3"><Info className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />{textarea()}</div>;
      break;
    case "code":
      body = <div className="rounded-xl bg-surface-2 px-4 py-3">{textarea()}</div>;
      break;
    case "item":
      body = b.postId ? (
        <div>
          <ItemCard item={p.item} />
          <AutoTextarea
            register={register}
            value={b.text}
            onChange={p.onChange}
            onKeyDown={p.onKeyDown}
            onPaste={p.onPaste}
            placeholder="Add a note about why it matters (optional)"
            aria-label="Note about this item"
            className="mt-1.5 w-full px-1 text-ui text-muted placeholder:text-faint"
          />
        </div>
      ) : (
        <ItemPicker register={register} onPick={p.onPickItem} onCancel={p.onCancelItem} />
      );
      break;
    default:
      body = textarea();
  }

  return (
    <div className={cn("group relative", BLOCK_SPACING[b.type])} data-block={b.type}>
      <div className="absolute -left-14 top-0.5 hidden items-center opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 sm:flex">
        <button type="button" onClick={p.onAddBelow} className="rounded p-0.5 text-faint hover:bg-surface-2 hover:text-fg" aria-label="Add a block below" title="Add a block below">
          <span aria-hidden className="block h-5 w-5 text-center leading-5">+</span>
        </button>
        <button type="button" onClick={() => setHandleOpen((o) => !o)} className="rounded p-0.5 text-faint hover:bg-surface-2 hover:text-fg" aria-label="Block options" aria-expanded={handleOpen}>
          <GripVertical className="h-5 w-5" />
        </button>
      </div>
      {/* On small screens the options sit at the end of the row. */}
      <button type="button" onClick={() => setHandleOpen((o) => !o)} className="absolute -right-1 top-0.5 rounded p-0.5 text-faint opacity-0 group-focus-within:opacity-100 sm:hidden" aria-label="Block options">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {handleOpen && (
        <Menu onClose={() => setHandleOpen(false)} className="left-0 top-7 w-56 sm:-left-8">
          <p className="px-2.5 pb-1 pt-1.5 text-micro font-medium uppercase tracking-wide text-faint">Turn into</p>
          <div className="max-h-56 overflow-y-auto">
            {TEXT_TYPES.filter((t) => t !== b.type).map((t) => (
              <MenuItem key={t} onClick={() => (setHandleOpen(false), p.onSetType(t))}>{BLOCK_LABELS[t].label}</MenuItem>
            ))}
          </div>
          <div className="my-1 border-t border-border" />
          {!p.isFirst && <MenuItem icon={<ArrowUp className="h-4 w-4" />} onClick={() => (setHandleOpen(false), p.onMove(-1))}>Move up</MenuItem>}
          {!p.isLast && <MenuItem icon={<ArrowDown className="h-4 w-4" />} onClick={() => (setHandleOpen(false), p.onMove(1))}>Move down</MenuItem>}
          <MenuItem icon={<CopyPlus className="h-4 w-4" />} onClick={() => (setHandleOpen(false), p.onDuplicate())}>Duplicate</MenuItem>
          <MenuItem icon={<Trash2 className="h-4 w-4" />} danger onClick={() => (setHandleOpen(false), p.onDelete())}>Delete</MenuItem>
        </Menu>
      )}
      {body}
      {p.slashIndex !== null && (
        <SlashMenu text={b.text} index={p.slashIndex} onPick={p.onPickSlash} />
      )}
    </div>
  );
}

function SlashMenu({ text, index, onPick }: { text: string; index: number; onPick: (t: BlockType) => void }) {
  const options = slashOptions(text);
  return (
    <div role="listbox" aria-label="Blocks" className="absolute left-0 top-full z-30 mt-1 max-h-72 w-72 overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-lg">
      {options.length === 0 ? (
        <p className="px-2.5 py-2 text-ui text-faint">No matching block</p>
      ) : (
        options.map((t, i) => (
          <button
            key={t}
            type="button"
            role="option"
            aria-selected={i === Math.min(index, options.length - 1)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(t)}
            className={cn("flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left", i === Math.min(index, options.length - 1) ? "bg-surface-2" : "hover:bg-surface-2")}
          >
            <span className="text-ui font-medium">{BLOCK_LABELS[t].label}</span>
            <span className="text-xs text-faint">{BLOCK_LABELS[t].hint}</span>
          </button>
        ))
      )}
    </div>
  );
}

function ItemPicker({
  register,
  onPick,
  onCancel,
}: {
  register: (el: HTMLElement | null) => void;
  onPick: (it: { id: string; title: string | null; url: string; author_name: string | null }) => void;
  onCancel: () => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: string; title: string | null; url: string; author_name: string | null }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const res = await findItemsForPage(q);
      if (cancelled) return;
      if (res.ok) {
        setResults(res.data);
        setError(null);
        setActive(0);
      } else setError(res.error);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <div className="rounded-xl border border-border bg-surface p-2 shadow-sm">
      <div className="flex items-center gap-2 px-1.5">
        <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden />
        <input
          ref={register}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search your library to link an item…"
          aria-label="Search saved items"
          className="h-8 w-full bg-transparent text-ui outline-none placeholder:text-faint"
          onKeyDown={(e) => {
            if (e.key === "Escape" || (e.key === "Backspace" && !q)) {
              e.preventDefault();
              onCancel();
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const n = results?.length || 1;
              setActive((a) => (a + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
            } else if (e.key === "Enter" && results?.[active]) {
              e.preventDefault();
              onPick(results[active]);
            }
          }}
        />
      </div>
      <div className="mt-1">
        {error ? (
          <p className="px-2 py-1.5 text-ui text-danger">{error}</p>
        ) : results === null ? (
          <p className="px-2 py-1.5 text-ui text-faint">Searching…</p>
        ) : results.length === 0 ? (
          <p className="px-2 py-1.5 text-ui text-faint">{q ? "Nothing in this library matches." : "This library has no saved items yet."}</p>
        ) : (
          results.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(r)}
              className={cn("block w-full truncate rounded-lg px-2 py-1.5 text-left text-ui", i === active ? "bg-surface-2" : "hover:bg-surface-2")}
            >
              <span className="font-medium">{r.title || r.url}</span>
              {r.author_name && <span className="text-faint"> · {r.author_name}</span>}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
