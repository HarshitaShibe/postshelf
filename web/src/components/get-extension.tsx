"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Bookmark, Check, CheckCircle2, Copy, Download, FolderOpen, MousePointerClick, Pin, PlugZap, RefreshCw, ShieldCheck, ToggleRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EXTENSION_DOWNLOAD, EXTENSION_VERSION, checkExtension, currentBrowser, isNewer, type BrowserInfo, type ExtensionStatus } from "@/lib/extension-client";
import { cn } from "@/lib/utils";

/** Whether the extension is installed; checked again whenever the tab regains focus (e.g. after installing it). */
export function useExtensionStatus(): ExtensionStatus | null {
  const [status, setStatus] = useState<ExtensionStatus | null>(null);
  useEffect(() => {
    let live = true;
    const check = () => void checkExtension().then((s) => live && setStatus(s));
    check();
    const onVisible = () => document.visibilityState === "visible" && check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return status;
}

const noop = () => () => {};
/** The visitor's browser. Null during server rendering. */
export function useBrowser(): BrowserInfo | null {
  return useSyncExternalStore(noop, currentBrowser, () => null);
}

export function GetExtension({ signedIn }: { signedIn: boolean }) {
  const status = useExtensionStatus();
  const browser = useBrowser();
  const installed = status?.installed ? status : null;
  const outdated = installed ? isNewer(EXTENSION_VERSION, installed.version) : false;
  const connectHref = installed ? `/extension/connect?ext=${installed.id}` : null;

  return (
    <div>
      <StatusBanner status={status} browser={browser} outdated={outdated} connectHref={connectHref} signedIn={signedIn} />

      {browser && !browser.supported ? (
        <Unsupported browser={browser} />
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={EXTENSION_DOWNLOAD} download className={buttonClasses("primary", "lg")}>
              <Download className="h-4 w-4" aria-hidden /> {installed && outdated ? "Download the update" : "Download the extension"}
            </a>
            <span className="text-ui text-faint">Version {EXTENSION_VERSION} · .zip, about 30 KB</span>
          </div>
          <p className="mt-3 max-w-xl text-ui text-muted">
            Postshelf isn&apos;t in the Chrome Web Store yet, so it&apos;s installed by hand. It takes about two minutes, once.
          </p>

          <ol className="mt-8 space-y-3">
            <Step n={1} icon={<FolderOpen className="h-4 w-4" />} title="Unzip it somewhere you'll keep it">
              Open your Downloads, right-click <Code>postshelf-extension-{EXTENSION_VERSION}.zip</Code> and choose <b>Extract All…</b> (on a Mac, double-click it). Move the folder somewhere
              safe, like Documents: {browser?.name ?? "the browser"} loads the extension from that folder, so don&apos;t delete it.
            </Step>
            <Step n={2} icon={<ToggleRight className="h-4 w-4" />} title="Open the extensions page and turn on Developer mode">
              Paste this into the address bar and press Enter (websites aren&apos;t allowed to link there): <CopyText text={browser?.extensionsUrl ?? "chrome://extensions"} />
              <br />
              Then turn on <b>Developer mode</b>, {browser?.devModeHint ?? "the switch at the top right"}.
            </Step>
            <Step n={3} icon={<MousePointerClick className="h-4 w-4" />} title="Click “Load unpacked” and choose the folder" done={Boolean(installed && !outdated)}>
              Pick the folder you unzipped: the one with <Code>manifest.json</Code> directly inside it. Postshelf appears in the list.
              {installed && !outdated && <span className="mt-1 block font-medium text-success">Installed (version {installed.version}).</span>}
            </Step>
            <Step n={4} icon={<Pin className="h-4 w-4" />} title="Pin it and connect" done={Boolean(installed?.connected)}>
              Click the puzzle-piece icon next to the address bar, then the pin beside Postshelf. Click the Postshelf icon → <b>Connect</b>
              {connectHref && !installed?.connected && (
                <>
                  , or{" "}
                  <Link href={connectHref} className="font-medium text-fg underline underline-offset-4">
                    connect it from here
                  </Link>
                </>
              )}
              .{installed?.connected && <span className="mt-1 block font-medium text-success">Connected.</span>}
            </Step>
          </ol>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <Note icon={<RefreshCw className="h-4 w-4" />} title="Updating">
              Download the new version, replace the old folder&apos;s contents with it, then press the reload arrow on Postshelf&apos;s card on the extensions page. You stay connected.
            </Note>
            <Note icon={<ShieldCheck className="h-4 w-4" />} title="“Disable developer mode extensions?”">
              Chrome may show this at start-up for any extension installed by hand. Click <b>Cancel</b> (or close it) to keep Postshelf. It saves only the links you choose; see the{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                privacy page
              </Link>
              .
            </Note>
          </div>
        </>
      )}
    </div>
  );
}

function StatusBanner({ status, browser, outdated, connectHref, signedIn }: { status: ExtensionStatus | null; browser: BrowserInfo | null; outdated: boolean; connectHref: string | null; signedIn: boolean }) {
  if (!status || !browser || !browser.supported || !status.installed) return null;
  if (outdated)
    return (
      <Banner tone="warning" icon={<RefreshCw className="h-4 w-4" />}>
        An older version of Postshelf is installed. Download version {EXTENSION_VERSION} below and replace the old folder with it.
      </Banner>
    );
  if (status.connected)
    return (
      <Banner tone="success" icon={<CheckCircle2 className="h-4 w-4" />}>
        Postshelf is installed and connected in this browser. Right-click any link → <b>Save to Postshelf</b>, or press <Kbd>Alt</Kbd> <Kbd>Shift</Kbd> <Kbd>S</Kbd>.
      </Banner>
    );
  return (
    <Banner tone="accent" icon={<PlugZap className="h-4 w-4" />} action={connectHref && <Link href={signedIn ? connectHref : `/login?next=${encodeURIComponent(connectHref)}`} className={buttonClasses("primary", "sm")}>Connect it</Link>}>
      Postshelf is installed. One step left: connect it to your library.
    </Banner>
  );
}

function Unsupported({ browser }: { browser: BrowserInfo }) {
  return (
    <div className="mt-8 rounded-2xl border border-border bg-surface p-6">
      <p className="flex items-center gap-2 font-medium">
        <Bookmark className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden /> In {browser.name}, use the Save to Postshelf bookmark
      </p>
      <p className="mt-2 text-ui text-muted">
        The extension runs in Chrome, Edge, Brave, Arc and Opera on a computer. Everywhere else, including Safari on Mac, iPhone and iPad, a bookmark does the same job with nothing to install:
        click it on any page to save that page.
      </p>
      <Link href="/settings#bookmark" className={buttonClasses("outline", "md", "mt-4")}>
        Get the bookmark
      </Link>
    </div>
  );
}

function Step({ n, icon, title, done, children }: { n: number; icon: ReactNode; title: string; done?: boolean; children: ReactNode }) {
  return (
    <li className={cn("flex gap-4 rounded-2xl border bg-surface p-4 sm:p-5", done ? "border-success/40" : "border-border")}>
      <span
        className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums", done ? "bg-success text-white" : "bg-surface-2 text-fg")}
        aria-label={done ? `Step ${n}, done` : `Step ${n}`}
      >
        {done ? <Check className="h-4 w-4" aria-hidden /> : n}
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-medium">
          <span className="text-faint" aria-hidden>
            {icon}
          </span>
          {title}
        </p>
        <div className="mt-1 text-ui leading-relaxed text-muted">{children}</div>
      </div>
    </li>
  );
}

function Note({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <span className="text-faint" aria-hidden>
          {icon}
        </span>
        {title}
      </p>
      <p className="mt-1 text-ui text-muted">{children}</p>
    </div>
  );
}

function Banner({ tone, icon, action, children }: { tone: "success" | "warning" | "accent"; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  const cls = { success: "border-success/30 bg-success/10", warning: "border-warning/30 bg-warning/10", accent: "border-[var(--accent)]/30 bg-[var(--accent-soft)]" }[tone];
  return (
    <div role="status" className={cn("mt-6 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-ui text-fg", cls)}>
      <span className="shrink-0" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}

function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-border bg-surface-2 py-0.5 pl-2.5 pr-0.5 align-middle font-mono text-[13px] text-fg">
      {text}
      <button
        type="button"
        onClick={() =>
          void navigator.clipboard.writeText(text).then(
            () => (setCopied(true), setTimeout(() => setCopied(false), 1500)),
            () => undefined,
          )
        }
        className="rounded-md p-1 text-faint hover:bg-surface hover:text-fg"
        aria-label={copied ? "Copied" : `Copy ${text}`}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </span>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-surface-2 px-1 py-px font-mono text-[13px] text-fg">{children}</code>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-border bg-surface px-1.5 py-px font-mono text-[11px] text-fg shadow-[0_1px_0_var(--border)]">{children}</kbd>;
}
