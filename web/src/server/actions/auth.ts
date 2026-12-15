"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, passwordSchema } from "@/lib/validation";
import { safeNextPath } from "@/lib/safe-redirect";
import { publicEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export type AuthFormState =
  | {
      error?: string;
      message?: string;
      fieldErrors?: Record<string, string>;
      email?: string;
      /** Sign-up hit an address that already has an account. */
      exists?: boolean;
      /** Sign-in hit an account whose email isn't confirmed yet. */
      unconfirmed?: boolean;
      /** A sign-in code was emailed (or would have been, for an unknown address). */
      codeSent?: boolean;
    }
  | undefined;

const ACCOUNT_EXISTS = "An account with this email already exists.";

function firstErrors(issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}

async function siteOrigin() {
  // Prefer the configured site URL so links in emails are never derived from a spoofable Host header in production.
  if (process.env.NODE_ENV === "production") return publicEnv.siteUrl;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : publicEnv.siteUrl;
}

/** Generic message: never reveal whether an email is registered. */
const BAD_CREDENTIALS = "Incorrect email or password.";

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, "Enter your password.").max(72) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Your email isn't confirmed yet.", email, unconfirmed: true };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again.", email };
    if (error.code !== "invalid_credentials") logger.warn("auth.sign_in_failed", { code: error.code, status: error.status });
    return { error: BAD_CREDENTIALS, email };
  }
  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = z
    .object({
      name: z.string().trim().min(1, "Enter your name.").max(80),
      email: emailSchema,
      password: passwordSchema,
    })
    .safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/dashboard`,
    },
  });
  if (error) {
    if (error.code === "weak_password") return { fieldErrors: { password: error.message }, email };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again.", email };
    if (error.code === "user_already_exists") return { error: ACCOUNT_EXISTS, exists: true, email };
    logger.warn("auth.sign_up_failed", { code: error.code, status: error.status });
    return { error: "Could not create your account. Please try again.", email };
  }
  if (data.session) redirect("/dashboard");
  // With email confirmation on, Supabase answers a sign-up for an already
  // confirmed address with a placeholder user that has no identities, and sends
  // nothing. Say so, instead of pretending a confirmation email is on its way.
  if (data.user && (data.user.identities?.length ?? 0) === 0) return { error: ACCOUNT_EXISTS, exists: true, email };
  return { message: "Check your inbox to confirm your email, then sign in.", email };
}

export type ResendResult = { ok: true } | { ok: false; error: string };

/** Sends the sign-up confirmation email again. Supabase rate-limits this per address too. */
export async function resendConfirmationAction(rawEmail: string): Promise<ResendResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { ok: false, error: "That email address isn't valid. Start over and re-enter it." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/dashboard` },
  });
  if (!error) return { ok: true };
  if (error.status === 429) return { ok: false, error: "Please wait a minute before asking for another email." };
  logger.warn("auth.resend_failed", { code: error.code, status: error.status });
  return { ok: false, error: "Couldn't send the email. Try again in a minute." };
}

const codeSchema = z
  .string()
  .transform((v) => v.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6,10}$/, "Enter the code from the email (numbers only)."));

/**
 * Emails a one-time sign-in code (plus a link) to an existing account. Never
 * creates accounts, and answers the same way whether or not the address has one.
 */
export async function requestSignInCodeAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0]?.message ?? "Enter a valid email." }, email };
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error?.status === 429) return { error: "Please wait a minute before asking for another code.", email };
  // Unknown addresses fail with a 4xx ("signups not allowed"); answer the same way so we
  // don't reveal who has an account. An outage (no status, or 5xx) is reported honestly.
  if (error && (!error.status || error.status >= 500)) {
    logger.warn("auth.sign_in_code_failed", { code: error.code, status: error.status });
    return { error: "Couldn't send the code right now. Try again in a minute.", email: parsed.data };
  }
  return { codeSent: true, email: parsed.data, message: "If there's an account for this email, a sign-in code is on its way." };
}

/**
 * Checks a code from a sign-up confirmation or sign-in email, signs the user in
 * and opens their library (or the page they were heading to).
 */
export async function verifyEmailCodeAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { error: "That email address isn't valid. Start over and re-enter it." };
  const token = codeSchema.safeParse(String(formData.get("token") ?? ""));
  if (!token.success) return { fieldErrors: { token: token.error.issues[0]?.message ?? "Enter the code from the email." }, email: email.data };

  const supabase = await createClient();
  let { error } = await supabase.auth.verifyOtp({ email: email.data, token: token.data, type: "email" });
  // Older auth servers only accept sign-up confirmation codes as type "signup".
  if (error && error.status !== 429) {
    const retry = await supabase.auth.verifyOtp({ email: email.data, token: token.data, type: "signup" });
    if (!retry.error) error = null;
  }
  if (error) {
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again.", email: email.data };
    if (!error.status || error.status >= 500) {
      logger.warn("auth.verify_code_unavailable", { code: error.code, status: error.status });
      return { error: "Couldn't check the code right now. Try again in a minute.", email: email.data };
    }
    if (error.code !== "otp_expired" && error.code !== "invalid_credentials") logger.warn("auth.verify_code_failed", { code: error.code, status: error.status });
    return { fieldErrors: { token: "That code is wrong or has expired. Use the newest email, or send a new one." }, email: email.data };
  }
  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

/** Sends a new sign-in code (the "Send a new code" button). Same privacy rules as above. */
export async function resendSignInCodeAction(rawEmail: string, rawNext?: string): Promise<ResendResult> {
  const fd = new FormData();
  fd.set("email", rawEmail);
  fd.set("next", rawNext ?? "");
  const res = await requestSignInCodeAction(undefined, fd);
  if (res?.codeSent) return { ok: true };
  return { ok: false, error: res?.error ?? res?.fieldErrors?.email ?? "Couldn't send the code. Try again in a minute." };
}

export async function requestPasswordResetAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0]?.message ?? "Enter a valid email." }, email };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error && error.status === 429) return { error: "Too many requests. Wait a minute and try again.", email };
  if (error) logger.warn("auth.reset_request_failed", { code: error.code, status: error.status });
  if (error && (!error.status || error.status >= 500)) return { error: "Couldn't send the email right now. Try again in a minute.", email };
  // Same response whether or not the account exists.
  return { message: "If an account exists for that email, a reset link is on its way.", email };
}

export async function updatePasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Passwords don't match.", path: ["confirm"] })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { fieldErrors: { password: "Choose a password different from your current one." } };
    if (error.code === "weak_password") return { fieldErrors: { password: error.message } };
    logger.warn("auth.update_password_failed", { code: error.code, status: error.status });
    return { error: "Could not update your password. Please try again." };
  }
  redirect("/dashboard?password=updated");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfileAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = z.object({ displayName: z.string().trim().min(1, "Enter a name.").max(80) }).safeParse({ displayName: formData.get("displayName") });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return { error: "You're signed out. Sign in again." };
  const { error } = await supabase.from("profiles").update({ display_name: parsed.data.displayName }).eq("id", uid);
  if (error) {
    logger.error("profile.update_failed", error);
    return { error: "Could not save your profile." };
  }
  return { message: "Profile saved." };
}

const DELETE_PHRASE = "DELETE";

/** Permanently delete the signed-in account and all of its data (cascades in Postgres). */
export async function deleteAccountAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (String(formData.get("confirm") ?? "").trim() !== DELETE_PHRASE) {
    return { fieldErrors: { confirm: `Type ${DELETE_PHRASE} to confirm.` } };
  }
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: "You're signed out. Sign in again." };
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    logger.error("account.delete_failed", error);
    return { error: "Could not delete your account. Please try again or contact support." };
  }
  logger.info("account.deleted");
  // The auth user no longer exists; clear the local session cookies.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?account=deleted");
}
