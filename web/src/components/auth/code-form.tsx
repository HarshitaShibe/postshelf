"use client";

import { useActionState } from "react";
import { verifyEmailCodeAction } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

/**
 * Enter the one-time code from a confirmation or sign-in email. On success the
 * server signs the user in and redirects, so they stay in this tab.
 */
export function CodeForm({ email, next, submitLabel = "Continue", autoFocus = true }: { email: string; next?: string; submitLabel?: string; autoFocus?: boolean }) {
  const [state, action, pending] = useActionState(verifyEmailCodeAction, undefined);
  const err = state?.fieldErrors?.token ?? state?.error;
  return (
    <form action={action} className="space-y-3 text-left" noValidate>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <Label htmlFor="token">Code from the email</Label>
        <Input
          id="token"
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={12}
          placeholder="123456"
          autoFocus={autoFocus}
          required
          aria-invalid={Boolean(err)}
          aria-describedby={err ? "token-error" : undefined}
          className="h-12 text-center font-mono text-xl tracking-[0.4em] placeholder:tracking-[0.4em] placeholder:text-faint/60"
        />
        <FieldError id="token-error">{err}</FieldError>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
