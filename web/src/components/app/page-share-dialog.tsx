"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Copy, Link2, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadPageShareLink, setPageShareLink } from "@/lib/actions/pages";
import { pageShareUrl } from "@/lib/pages";

export function PageShareDialog({
  open,
  onClose,
  pageId,
  pageTitle,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  pageId: string;
  pageTitle: string;
  onChange?: (shared: boolean) => void;
}) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadPageShareLink(pageId).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setToken(res.data.token);
        setLoadError(null);
      } else setLoadError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [open, pageId]);

  const link = token ? pageShareUrl(window.location.origin, token) : null;

  function change(action: "enable" | "reset" | "disable") {
    startTransition(async () => {
      const res = await setPageShareLink(pageId, action);
      if (!res.ok) return void toast.error(res.error);
      setToken(res.data.token);
      onChange?.(Boolean(res.data.token));
      setCopied(false);
      toast.success(res.message);
    });
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the link and copy it yourself.");
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Share “${pageTitle}”`}
      description="People with the link see a read-only copy of this page, always up to date. Linked saved items show their title and link only; notes on them are never shared."
    >
      {token === undefined ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted">
          {loadError ?? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
            </>
          )}
        </div>
      ) : (
        <section aria-labelledby="page-share-heading">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 id="page-share-heading" className="type-h3 flex items-center gap-1.5">
                <Link2 className="h-4 w-4" aria-hidden /> Anyone with the link
              </h3>
              <p className="mt-0.5 text-ui text-muted">{link ? "Anyone who has the link can view, without signing in." : "Off. Only people in this library can see the page."}</p>
            </div>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                role="switch"
                aria-label="Share with anyone who has the link"
                checked={Boolean(link)}
                disabled={pending}
                onChange={(e) => change(e.target.checked ? "enable" : "disable")}
                className="h-4 w-4 accent-[var(--fg)]"
              />
            </label>
          </div>
          {link && (
            <div className="mt-3 space-y-2">
              <div className="flex gap-2">
                <Input readOnly value={link} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
                <Button variant="outline" onClick={copy} aria-label="Copy link">
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <button type="button" onClick={() => change("reset")} disabled={pending} className="inline-flex items-center gap-1 text-ui text-muted hover:text-fg">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Create a new link (the old one stops working)
              </button>
            </div>
          )}
        </section>
      )}
    </Dialog>
  );
}
