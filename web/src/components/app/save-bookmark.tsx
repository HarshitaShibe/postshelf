"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bookmark, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { bookmarkletFor } from "@/lib/save-link";

const noSubscribe = () => () => {};

/** A "Save to Postshelf" bookmark for any browser, including Safari on Mac, iPhone and iPad. */
export function SaveBookmark() {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const code = origin ? bookmarkletFor(origin) : "";
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // React refuses javascript: links in JSX, so the bookmark's address is set here.
    if (code) linkRef.current?.setAttribute("href", code);
  }, [code]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the code below and copy it instead.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border-strong bg-surface-2/60 p-4 sm:flex-row sm:items-center">
        <a
          ref={linkRef}
          href="#"
          draggable
          onClick={(e) => {
            e.preventDefault();
            toast("Drag this button to your bookmarks bar, then click it on any page.");
          }}
          className="inline-flex cursor-grab items-center gap-2 rounded-lg bg-fg px-3.5 py-2 text-ui font-medium text-bg shadow-sm active:cursor-grabbing"
        >
          <Bookmark className="h-4 w-4" aria-hidden /> Save to Postshelf
        </a>
        <p className="text-ui text-muted">Drag this button to your bookmarks bar. Show the bar with Ctrl+Shift+B (Cmd+Shift+B on a Mac).</p>
      </div>

      <p className="text-ui text-muted">
        Click it on any page and Postshelf opens with that page&apos;s link filled in. It reads only the page&apos;s address. On LinkedIn, open the post itself first
        (click its time stamp), so the bookmark saves that post rather than your feed.
      </p>

      <details className="group rounded-lg border border-border px-4 py-3 text-ui">
        <summary className="cursor-pointer font-medium">On iPhone, iPad, or if dragging doesn&apos;t work</summary>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
          <li>Bookmark this page (Share → Add Bookmark in Safari).</li>
          <li>Copy the bookmark code below.</li>
          <li>Edit that bookmark: name it &quot;Save to Postshelf&quot; and paste the code as its address.</li>
          <li>On any page, open your bookmarks and tap it.</li>
        </ol>
        <div className="mt-3 flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-md bg-surface-2 px-2.5 py-1.5 font-mono text-micro text-muted" title={code}>
            {code || "…"}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={copy} disabled={!code}>
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            {copied ? "Copied" : "Copy code"}
          </Button>
        </div>
      </details>
    </div>
  );
}
