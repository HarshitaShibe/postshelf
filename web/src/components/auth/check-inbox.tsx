"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowUpRight, CheckCircle2, MailCheck, RotateCw } from "lucide-react";
import type { ResendResult } from "@/server/actions/auth";
import { Button, buttonClasses } from "@/components/ui/button";
import { CodeForm } from "@/components/auth/code-form";
import { inboxFor } from "@/lib/webmail";

const COOLDOWN = 60;

/**
 * "Check your inbox" after we email a confirmation or sign-in code. The person
 * can type the code here (and stay in this tab) or click the link in the email.
 */
export function CheckInbox({
  email,
  kind = "confirm",
  next,
  onResend,
  onStartOver,
}: {
  email: string;
  kind?: "confirm" | "signin";
  next?: string;
  onResend: () => Promise<ResendResult>;
  onStartOver: () => void;
}) {
  const [wait, setWait] = useState(COOLDOWN);
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const inbox = inboxFor(email);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function resend() {
    setNote(null);
    startTransition(async () => {
      try {
        const res = await onResend();
        if (res.ok) {
          setNote({ kind: "ok", text: "Sent again. Use the code in the newest email." });
          setWait(COOLDOWN);
        } else setNote({ kind: "error", text: res.error });
      } catch {
        setNote({ kind: "error", text: "You seem to be offline. Check your connection and try again." });
      }
    });
  }

  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 ring-1 ring-success/20">
        <MailCheck className="h-6 w-6 text-success" aria-hidden />
      </div>
      <h2 className="type-h2">Check your inbox</h2>
      <p className="mt-1 text-sm text-muted">{kind === "confirm" ? "We sent a confirmation code to" : "If there's an account, we sent a sign-in code to"}</p>
      <p className="mt-0.5 break-all text-sm font-medium text-fg">{email}</p>

      <div className="mt-5">
        <CodeForm email={email} next={next} submitLabel={kind === "confirm" ? "Confirm and open my library" : "Sign in"} />
      </div>
      <p className="mt-3 text-xs text-faint">Or click the button in the email. It works in any browser.</p>

      {inbox && (
        <a href={inbox.href} target="_blank" rel="noopener noreferrer" className={buttonClasses("outline", "md", "mt-4 w-full")}>
          {inbox.label} <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      )}

      <div className="mt-5 flex flex-col items-center rounded-xl border border-border bg-surface-2/60 px-5 py-4 text-center text-ui text-muted">
        <p className="mx-auto max-w-[18rem] leading-relaxed">
          <span className="block font-medium text-fg">Nothing yet? It can take a minute.</span>
          <span className="block">
            Check <span className="font-medium text-fg">Spam</span> and <span className="font-medium text-fg">Promotions</span> too.
          </span>
        </p>
        <Button variant="outline" size="sm" className="mt-3.5 bg-surface" onClick={resend} loading={pending} disabled={wait > 0 || pending}>
          <RotateCw className="h-3.5 w-3.5" aria-hidden />
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </Button>
        {note && (
          <p role={note.kind === "error" ? "alert" : "status"} className={`mt-2.5 flex items-center justify-center gap-1.5 ${note.kind === "error" ? "text-danger" : "text-fg"}`}>
            {note.kind === "ok" && <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden />}
            {note.text}
          </p>
        )}
      </div>

      <p className="mt-5 text-ui text-muted">
        Wrong address?{" "}
        <button type="button" onClick={onStartOver} className="font-medium text-fg hover:underline">
          Use a different email
        </button>
      </p>
    </div>
  );
}
