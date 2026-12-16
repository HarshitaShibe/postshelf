"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Mail, TriangleAlert } from "lucide-react";
import {
  requestPasswordResetAction,
  requestSignInCodeAction,
  resendConfirmationAction,
  resendSignInCodeAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type AuthFormState,
} from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { AuthCard } from "@/components/auth/auth-card";
import { CheckInbox } from "@/components/auth/check-inbox";

/*
 * The email typed on one auth page is remembered for this tab (sessionStorage),
 * so sign-in, sign-up and password reset don't make people type it again.
 * Never put in the URL, where it would end up in history and server logs.
 */
const EMAIL_KEY = "postshelf-auth-email";
function rememberEmail(v: string) {
  try {
    if (v.trim()) sessionStorage.setItem(EMAIL_KEY, v.trim());
  } catch {
    // Storage can be blocked; prefill is a nicety.
  }
}
function rememberedEmail(): string {
  try {
    return sessionStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

function FormAlert({ state }: { state: AuthFormState }) {
  if (state?.exists)
    return (
      <div role="alert" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-3 text-ui text-fg">
        <p className="flex items-start gap-2 font-medium">
          <TriangleAlert className="mt-px h-4 w-4 shrink-0 text-warning" aria-hidden />
          {state.error}
        </p>
        <p className="mt-1 pl-6 text-muted">
          <Link href="/login" className="font-medium text-fg underline underline-offset-4">
            Sign in instead
          </Link>
          {" · "}
          <Link href="/forgot-password" className="font-medium text-fg underline underline-offset-4">
            Reset your password
          </Link>
        </p>
      </div>
    );
  if (state?.error)
    return (
      <div role="alert" className="rounded-lg border border-danger/20 bg-danger-soft px-3 py-2.5 text-ui text-danger">
        {state.error}
      </div>
    );
  if (state?.message)
    return (
      <div role="status" className="flex items-start gap-2 rounded-lg border border-success/25 bg-success/10 px-3 py-2.5 text-ui text-fg">
        <CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-success" aria-hidden />
        {state.message}
      </div>
    );
  return null;
}

type FieldProps = {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  state: AuthFormState;
  defaultValue?: string;
  autoFocus?: boolean;
  onValue?: (v: string) => void;
  /** With autoFocus: when the field starts filled in, focus this field of the form instead. */
  focusNextIfFilled?: string;
  extra?: React.ReactNode;
  hint?: React.ReactNode;
};

function Field({ name, label, type = "text", autoComplete, state, defaultValue, autoFocus, onValue, focusNextIfFilled, extra, hint }: FieldProps) {
  const err = state?.fieldErrors?.[name];
  const ref = useRef<HTMLInputElement>(null);
  const isEmail = type === "email";
  useEffect(() => {
    const el = ref.current;
    if (!el || !isEmail) return;
    // Someone is already typing (the page can finish loading mid-word): leave the form alone,
    // or the remembered address would be added to what they typed.
    const active = document.activeElement;
    if (active === el || (autoFocus && active && active !== document.body && el.form?.contains(active))) return;
    if (!el.value) {
      const saved = rememberedEmail();
      if (saved) {
        el.value = saved;
        onValue?.(saved);
      }
    }
    if (autoFocus) {
      const next = focusNextIfFilled && el.value ? el.form?.elements.namedItem(focusNextIfFilled) : null;
      (next instanceof HTMLElement ? next : el).focus();
    }
    // Only on mount: fill an empty email field once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor={name}>{label}</Label>
        {extra}
      </div>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        ref={ref}
        defaultValue={defaultValue}
        // Email fields focus themselves after the prefill above, so the two can't race.
        autoFocus={autoFocus && !isEmail}
        onChange={(e) => {
          if (isEmail) rememberEmail(e.target.value);
          onValue?.(e.target.value);
        }}
        required
        aria-invalid={Boolean(err)}
        aria-describedby={err ? `${name}-error` : undefined}
        className="h-10"
      />
      <FieldError id={`${name}-error`}>{err}</FieldError>
      {!err && hint}
    </div>
  );
}

/** Password input with a Show/Hide button and a Caps Lock warning. */
function PasswordField({ name, label, autoComplete, state, autoFocus, extra, hint }: Omit<FieldProps, "type" | "defaultValue" | "onValue">) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const err = state?.fieldErrors?.[name];
  const describedBy = [err ? `${name}-error` : null, caps ? `${name}-caps` : null].filter(Boolean).join(" ") || undefined;
  const checkCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor={name}>{label}</Label>
        {extra}
      </div>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          onBlur={() => setCaps(false)}
          aria-invalid={Boolean(err)}
          aria-describedby={describedBy}
          className="h-10 pr-16"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={name}
          className="absolute inset-y-1 right-1 inline-flex items-center gap-1 rounded-md px-2 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      <FieldError id={`${name}-error`}>{err}</FieldError>
      {caps && (
        <p id={`${name}-caps`} className="mt-1.5 flex items-center gap-1.5 text-ui text-warning">
          <TriangleAlert className="h-3.5 w-3.5" aria-hidden /> Caps Lock is on.
        </p>
      )}
      {!err && !caps && hint}
    </div>
  );
}

/* ---------------- Sign in ---------------- */

export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"password" | "code">("password");
  const [email, setEmail] = useState("");
  const [inbox, setInbox] = useState<{ kind: "confirm" | "signin"; email: string } | null>(null);
  const [round, setRound] = useState(0);

  if (inbox) {
    return (
      <CheckInbox
        email={inbox.email}
        kind={inbox.kind}
        next={next}
        onResend={() => (inbox.kind === "confirm" ? resendConfirmationAction(inbox.email) : resendSignInCodeAction(inbox.email, next))}
        onStartOver={() => {
          setInbox(null);
          setRound((r) => r + 1);
        }}
      />
    );
  }

  return (
    <div>
      {mode === "password" ? (
        <PasswordSignIn key={`p${round}`} next={next} email={email} onEmail={setEmail} onConfirmSent={(e) => setInbox({ kind: "confirm", email: e })} />
      ) : (
        <CodeSignIn key={`c${round}`} next={next} email={email} onEmail={setEmail} onSent={(e) => setInbox({ kind: "signin", email: e })} />
      )}
      <div className="my-5 flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setMode((m) => (m === "password" ? "code" : "password"))}>
        {mode === "password" ? (
          <>
            <Mail className="h-4 w-4" aria-hidden /> Email me a sign-in code
          </>
        ) : (
          "Sign in with my password"
        )}
      </Button>
    </div>
  );
}

function PasswordSignIn({ next, email, onEmail, onConfirmSent }: { next?: string; email: string; onEmail: (v: string) => void; onConfirmSent: (email: string) => void }) {
  const [state, action, pending] = useActionState(signInAction, undefined);
  const [resending, startResend] = useTransition();
  const [resendError, setResendError] = useState<string | null>(null);

  function sendConfirmation(address: string) {
    setResendError(null);
    startResend(async () => {
      try {
        const res = await resendConfirmationAction(address);
        if (res.ok) onConfirmSent(address);
        else setResendError(res.error);
      } catch {
        setResendError("You seem to be offline. Check your connection and try again.");
      }
    });
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.unconfirmed ? (
        <div role="alert" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-3 text-ui text-fg">
          <p className="flex items-start gap-2 font-medium">
            <TriangleAlert className="mt-px h-4 w-4 shrink-0 text-warning" aria-hidden />
            {state.error}
          </p>
          <p className="mt-1 pl-6 text-muted">We can email you a new code to confirm it, and then you&apos;re in.</p>
          <div className="mt-2.5 pl-6">
            <Button type="button" size="sm" variant="outline" loading={resending} onClick={() => sendConfirmation(state.email ?? email)}>
              Email me a confirmation code
            </Button>
            {resendError && <p className="mt-2 text-danger">{resendError}</p>}
          </div>
        </div>
      ) : (
        <FormAlert state={state} />
      )}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field name="email" label="Email" type="email" autoComplete="email" state={state} defaultValue={state?.email ?? email} autoFocus focusNextIfFilled="password" onValue={onEmail} />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        state={state}
        extra={
          <Link href="/forgot-password" className="mb-1.5 text-ui text-muted hover:text-fg">
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function CodeSignIn({ next, email, onEmail, onSent }: { next?: string; email: string; onEmail: (v: string) => void; onSent: (email: string) => void }) {
  const [state, action, pending] = useActionState(async (prev: AuthFormState, data: FormData) => {
    const res = await requestSignInCodeAction(prev, data);
    if (res?.codeSent && res.email) onSent(res.email);
    return res;
  }, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      {!state?.codeSent && <FormAlert state={state} />}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        state={state}
        defaultValue={state?.email ?? email}
        autoFocus
        onValue={onEmail}
        hint={<p className="mt-1.5 text-xs text-faint">We&apos;ll email you a code. No password needed.</p>}
      />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Email me a code
      </Button>
    </form>
  );
}

/* ---------------- Sign up ---------------- */

/** The whole sign-up card: the form, then "check your inbox" (with a code box) once the email is sent. */
export function SignupPanel() {
  const [round, setRound] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <AuthCard title="One more step" subtitle="Confirm your email to open your library.">
        <CheckInbox
          email={sentTo}
          kind="confirm"
          onResend={() => resendConfirmationAction(sentTo)}
          onStartOver={() => {
            setSentTo(null);
            setRound((r) => r + 1);
          }}
        />
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Create your library"
      subtitle="It takes a minute. No credit card needed."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-fg hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm key={round} onSent={setSentTo} />
    </AuthCard>
  );
}

function SignupForm({ onSent }: { onSent: (email: string) => void }) {
  const [state, action, pending] = useActionState(async (prev: AuthFormState, data: FormData) => {
    const next = await signUpAction(prev, data);
    if (next?.message && next.email) onSent(next.email);
    return next;
  }, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Field name="name" label="Name" autoComplete="name" state={state} autoFocus />
      <Field name="email" label="Email" type="email" autoComplete="email" state={state} defaultValue={state?.email} />
      <PasswordField name="password" label="Password" autoComplete="new-password" state={state} hint={<p className="mt-1.5 text-xs text-faint">At least 8 characters.</p>} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Creating your library…" : "Create account"}
      </Button>
    </form>
  );
}

/* ---------------- Password reset ---------------- */

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Field name="email" label="Email" type="email" autoComplete="email" state={state} defaultValue={state?.email} autoFocus />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Send reset link
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <PasswordField name="password" label="New password" autoComplete="new-password" state={state} autoFocus hint={<p className="mt-1.5 text-xs text-faint">At least 8 characters.</p>} />
      <PasswordField name="confirm" label="Confirm new password" autoComplete="new-password" state={state} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Update password
      </Button>
    </form>
  );
}
