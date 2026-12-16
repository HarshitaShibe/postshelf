"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftRight, Check, CheckCircle2, Download, Keyboard, Loader2, MousePointerClick, Pin, PlugZap, ShieldAlert, X } from "lucide-react";
import { createApiToken } from "@/lib/actions/tokens";
import { Button, buttonClasses } from "@/components/ui/button";
import { LogoMark } from "@/components/brand";
import { Kbd, useExtensionStatus } from "@/components/get-extension";
import { EXTENSION_VERSION, isNewer } from "@/lib/extension-client";
import { cn } from "@/lib/utils";

type ChromeRuntime = { sendMessage: (id: string, msg: unknown, cb: (res: unknown) => void) => void; lastError?: { message?: string } };

function chromeRuntime(): ChromeRuntime | null {
  const c = (globalThis as { chrome?: { runtime?: ChromeRuntime } }).chrome;
  return c?.runtime?.sendMessage ? c.runtime : null;
}

export function ConnectExtension({ extensionId, requestedId, apiBase, email }: { extensionId: string | null; requestedId: string | null; apiBase: string; email: string | null }) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const status = useExtensionStatus();

  if (!extensionId) {
    return (
      <Card icon={<ShieldAlert className="h-5 w-5 text-danger" />} tone="danger" title="Unknown extension">
        <p className="text-sm text-muted">
          {requestedId
            ? "This request didn't come from the Postshelf extension, so nothing was connected and no access was given."
            : "Open this page from the extension: click the Postshelf icon in your toolbar, then Connect."}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/get-extension" className={buttonClasses("primary")}>
            <Download className="h-4 w-4" aria-hidden /> Get the extension
          </Link>
          <Link href="/settings#extension" className={buttonClasses("ghost")}>
            Manage connections
          </Link>
        </div>
      </Card>
    );
  }

  const found = status?.installed && status.id === extensionId ? status : null;
  const missing = status !== null && !found;

  function connect() {
    setError(null);
    startTransition(async () => {
      const runtime = chromeRuntime();
      if (!runtime) {
        setState("error");
        setError("This browser doesn't have the Postshelf extension. Install it, then click Connect in the extension.");
        return;
      }
      const res = await createApiToken("Chrome extension");
      if (!res.ok) {
        setState("error");
        setError(res.error);
        return;
      }
      runtime.sendMessage(extensionId!, { type: "postshelf:connect", token: res.data.token, apiBase }, (reply) => {
        const ok = (reply as { ok?: boolean } | undefined)?.ok;
        if (runtime.lastError || !ok) {
          setState("error");
          setError("The extension didn't accept the connection. Make sure it's installed and up to date, then try again.");
        } else {
          setState("done");
        }
      });
    });
  }

  if (state === "done") {
    return (
      <Card icon={<CheckCircle2 className="h-5 w-5 text-success" />} tone="success" title="Extension connected">
        <p className="text-sm text-muted">
          Everything you save goes to {email ? <b className="font-medium text-fg">{email}</b> : "your library"}. You can close this tab.
        </p>
        <p className="mt-6 text-xs font-medium uppercase tracking-wide text-faint">Three ways to save</p>
        <ul className="mt-2 space-y-2">
          <Tip icon={<MousePointerClick className="h-4 w-4" />}>
            <b className="font-medium text-fg">Right-click</b> any link, image or LinkedIn post → <b className="font-medium text-fg">Save to Postshelf</b>.
          </Tip>
          <Tip icon={<Pin className="h-4 w-4" />}>
            <b className="font-medium text-fg">Click the Postshelf icon</b> to save the page you&apos;re on. Not in the toolbar? Click the puzzle-piece icon and pin it.
          </Tip>
          <Tip icon={<Keyboard className="h-4 w-4" />}>
            Or press <Kbd>Alt</Kbd> <Kbd>Shift</Kbd> <Kbd>S</Kbd>.
          </Tip>
        </ul>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/dashboard" className={buttonClasses("primary")}>
            Go to your library
          </Link>
          <Link href="/settings#extension" className={buttonClasses("ghost")}>
            Manage connections
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card icon={<PlugZap className="h-5 w-5 text-[var(--accent)]" />} title="Connect the browser extension?" badge={<Detected status={status === null ? "checking" : found ? (isNewer(EXTENSION_VERSION, found.version) ? "old" : "ok") : "missing"} version={found?.version ?? null} />}>
      {email && (
        <p className="text-sm text-muted">
          It will save to the library of <b className="font-medium text-fg">{email}</b>.
        </p>
      )}
      {found?.connected && <p className="mt-2 text-sm text-muted">It&apos;s already connected. Connecting again gives it a new connection; the old one stops working.</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Permissions title="It can" good items={["Save the links you choose", "See your collection and tag names, so you can pick them"]} />
        <Permissions title="It can't" items={["Read your notes or library", "Change or delete anything", "Read LinkedIn posts, cookies or your account"]} />
      </div>

      {missing && !error && (
        <p className="mt-4 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-ui text-fg">
          The extension isn&apos;t answering in this browser. If you haven&apos;t installed it yet,{" "}
          <Link href="/get-extension" className="font-medium underline underline-offset-4">
            get it here
          </Link>
          .
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-ui text-danger">
          {error}{" "}
          {missing && (
            <Link href="/get-extension" className="font-medium underline underline-offset-4">
              Install the extension
            </Link>
          )}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button onClick={connect} loading={pending} size="lg">
          Connect extension
        </Button>
        <Link href="/dashboard" className={buttonClasses("ghost", "lg")}>
          Cancel
        </Link>
      </div>
      <p className="mt-4 text-xs text-faint">You can disconnect it any time in Settings → Browser extension.</p>
    </Card>
  );
}

function Detected({ status, version }: { status: "checking" | "ok" | "old" | "missing"; version: string | null }) {
  const map = {
    checking: { cls: "text-faint", icon: <Loader2 className="h-3 w-3 animate-spin" />, text: "Looking for the extension…" },
    ok: { cls: "text-success", icon: <Check className="h-3 w-3" />, text: `Extension found${version ? ` · v${version}` : ""}` },
    old: { cls: "text-warning", icon: <Check className="h-3 w-3" />, text: "Extension found · update available" },
    missing: { cls: "text-muted", icon: <X className="h-3 w-3" />, text: "Extension not found" },
  }[status];
  return (
    <span role="status" className={cn("inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-xs", map.cls)}>
      {map.icon}
      {map.text}
    </span>
  );
}

function Permissions({ title, items, good }: { title: string; items: string[]; good?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-faint">{title}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-ui text-fg">
            {good ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden />}
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-xl border border-border px-3 py-2.5 text-ui text-muted">
      <span className="mt-0.5 text-faint" aria-hidden>
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Card({ icon, title, tone, badge, children }: { icon: ReactNode; title: string; tone?: "success" | "danger"; badge?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <ArrowLeftRight className="h-4 w-4 text-faint" aria-hidden />
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", tone === "success" ? "bg-success/10" : tone === "danger" ? "bg-danger-soft" : "bg-[var(--accent-soft)]")}>{icon}</span>
        </div>
        {badge}
      </div>
      <h1 className="type-h1">{title}</h1>
      <div className="mt-2">{children}</div>
    </div>
  );
}
