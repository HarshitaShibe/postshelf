"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, CopyPlus, Loader2, MoreHorizontal, Share2, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageShareDialog } from "@/components/app/page-share-dialog";
import { deletePage, duplicatePage, savePage } from "@/lib/actions/pages";
import type { PageKind } from "@/lib/page-templates";
import { cn } from "@/lib/utils";

type SaveState = "saved" | "dirty" | "saving" | "error";
const ICONS = ["📊", "💰", "🗒️", "📖", "🗓️", "📣", "🎓", "📈", "✅", "🎯", "🚀", "💡", "📌", "🧠", "🌱", "✍️"];

/** Debounced autosave of { title, icon, content }, with a visible state and a guard on leaving. */
export function usePageAutosave(id: string, kind: PageKind, snapshot: { title: string; icon: string | null; content: unknown }, initialSavedAt: string) {
  const [save, setSave] = useState<SaveState>("saved");
  const [savedAt, setSavedAt] = useState(initialSavedAt);
  const latest = useRef(snapshot);
  useLayoutEffect(() => {
    latest.current = snapshot;
  });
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
    const { title, icon, content } = latest.current;
    const res = await savePage(id, kind, { title: title.trim(), icon, content });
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
  }, [id, kind]);

  useEffect(() => {
    again.current = () => void flush();
  }, [flush]);

  const touch = useCallback(() => {
    version.current++;
    setSave("dirty");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }, [flush]);

  const forget = useCallback(() => {
    version.current = savedVersion.current;
  }, []);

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

  return { save, savedAt, touch, flush, forget };
}

export function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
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
  return (
    <span className="inline-flex items-center gap-1 text-xs text-faint" aria-live="polite">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Saved
    </span>
  );
}

export function PopMenu({ children, onClose, className }: { children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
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

export function PopMenuItem({ children, icon, onClick, danger }: { children: ReactNode; icon?: ReactNode; onClick: () => void; danger?: boolean }) {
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

export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function fileName(title: string, ext: string) {
  return `${(title.trim() || "page").replace(/[^\w\- ]+/g, "").slice(0, 80) || "page"}.${ext}`;
}

/** Header, icon and title shared by spreadsheet and calendar pages. */
export function PageShell({
  id,
  title,
  icon,
  onTitle,
  onIcon,
  canEdit,
  canShare,
  shared: initiallyShared,
  saveState,
  onRetry,
  flush,
  forget,
  subtitle,
  menu,
  toolbar,
  children,
}: {
  id: string;
  title: string;
  icon: string | null;
  onTitle: (t: string) => void;
  onIcon: (i: string | null) => void;
  canEdit: boolean;
  canShare: boolean;
  shared: boolean;
  saveState: SaveState;
  onRetry: () => void;
  flush: () => Promise<void>;
  forget: () => void;
  subtitle?: ReactNode;
  menu: (close: () => void) => ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [shared, setShared] = useState(initiallyShared);
  const [shareOpen, setShareOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [iconOpen, setIconOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function duplicate() {
    setMenuOpen(false);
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
    forget();
    toast.success(res.message);
    router.push("/pages");
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/pages" className="inline-flex items-center gap-1.5 text-ui text-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Pages
        </Link>
        <div className="flex items-center gap-2">
          {canEdit && <SaveIndicator state={saveState} onRetry={onRetry} />}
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
              <PopMenu onClose={() => setMenuOpen(false)} className="right-0 top-9 w-52">
                {menu(() => setMenuOpen(false))}
                {canEdit && <PopMenuItem icon={<CopyPlus className="h-4 w-4" />} onClick={duplicate}>Duplicate</PopMenuItem>}
                {canEdit && (
                  <PopMenuItem icon={<Trash2 className="h-4 w-4" />} danger onClick={() => (setMenuOpen(false), setDeleteOpen(true))}>
                    Delete page
                  </PopMenuItem>
                )}
              </PopMenu>
            )}
          </div>
        </div>
      </div>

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
          <PopMenu onClose={() => setIconOpen(false)} className="left-0 top-12 w-64 p-2">
            <div className="grid grid-cols-8 gap-1">
              {ICONS.map((ic) => (
                <button key={ic} type="button" className="rounded-md p-1 text-xl hover:bg-surface-2" onClick={() => (onIcon(ic), setIconOpen(false))}>
                  {ic}
                </button>
              ))}
            </div>
            {icon && (
              <button type="button" className="mt-2 w-full rounded-md px-2 py-1 text-left text-ui text-muted hover:bg-surface-2" onClick={() => (onIcon(null), setIconOpen(false))}>
                Remove icon
              </button>
            )}
          </PopMenu>
        )}
      </div>
      {canEdit ? (
        <input
          value={title}
          onChange={(e) => onTitle(e.target.value)}
          placeholder="Untitled"
          aria-label="Page title"
          maxLength={200}
          className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-faint sm:text-4xl"
        />
      ) : (
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title || "Untitled"}</h1>
      )}
      {subtitle && <p className="mt-2 text-xs text-faint">{subtitle}</p>}
      {toolbar && <div className="mt-6">{toolbar}</div>}
      <div className="mt-4 pb-24">{children}</div>

      <PageShareDialog open={shareOpen} onClose={() => setShareOpen(false)} pageId={id} pageTitle={title || "Untitled"} onChange={setShared} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={onDelete}
        loading={deleting}
        title="Delete this page?"
        description="The page and its share link are deleted for everyone. This can't be undone."
        confirmLabel="Delete page"
      />
    </div>
  );
}
