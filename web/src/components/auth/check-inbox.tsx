"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, MailCheck, RotateCw } from "lucide-react";
import { resendConfirmationAction } from "@/server/actions/auth";
import { Button, buttonClasses } from "@/components/ui/button";
import { inboxFor } from "@/lib/webmail";

const COOLDOWN = 60;

/** Shown after sign-up when the account needs email confirmation. */
export function CheckInbox({ email, onStartOver }: { email: string; onStartOver: () => void }) {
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
        const res = await resendConfirmationAction(email);
        if (res.ok) {
          setNote({ kind: "ok", text: "Sent again. The newest email's link is the one that works." });
          setWait(COOLDOWN);
        } else setNote({ kind: "error", text: res.error });
      } catch {
        setNote({ kind: "error", text: "You seem to be offline. Check your connection and try again." });
      }
    });
  }

  return (
    <div className="text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-success/10 ring-1 ring-success/20">
        <MailCheck className="h-7 w-7 text-success" aria-hidden />
      </div>
      <h2 className="text-lg font-semibold tracking-tight">Check your inbox</h2>
      <p className="mt-1.5 text-sm text-muted">We sent a confirmation link to</p>
      <p className="mt-1 break-all text-[15px] font-medium text-fg">{email}</p>

      <ol className="mx-auto mt-6 max-w-xs space-y-2.5 text-left text-[13px] text-muted">
        {["Open the email from Postshelf.", "Click the confirmation link in it.", "You'll land in your library, signed in."].map((step, i) => (
          <li key={step} className="flex items-start gap-2.5">
            <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-fg">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>

      {inbox && (
        <a href={inbox.href} target="_blank" rel="noopener noreferrer" className={buttonClasses("primary", "lg", "mt-6 w-full")}>
          {inbox.label} <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      )}

      <div className="mt-5 rounded-xl bg-surface-2 px-4 py-3 text-[13px] text-muted">
        <p>
          Nothing yet? It can take a minute. Check <span className="font-medium text-fg">Spam</span> or{" "}
          <span className="font-medium text-fg">Promotions</span> too.
        </p>
        <Button variant="outline" size="sm" className="mt-3" onClick={resend} loading={pending} disabled={wait > 0 || pending}>
          <RotateCw className="h-3.5 w-3.5" aria-hidden />
          {wait > 0 ? `Resend email in ${wait}s` : "Resend email"}
        </Button>
        {note && (
          <p role={note.kind === "error" ? "alert" : "status"} className={`mt-2.5 flex items-center justify-center gap-1.5 ${note.kind === "error" ? "text-danger" : "text-fg"}`}>
            {note.kind === "ok" && <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden />}
            {note.text}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="whitespace-nowrap">
          Wrong address?{" "}
          <button type="button" onClick={onStartOver} className="font-medium text-fg hover:underline">
            Start over
          </button>
        </span>
        <span className="hidden h-3.5 w-px bg-border sm:block" aria-hidden />
        <span className="whitespace-nowrap">
          Confirmed?{" "}
          <Link href="/login" className="font-medium text-fg hover:underline">
            Sign in
          </Link>
        </span>
      </div>
    </div>
  );
}
