import "server-only";
import nodemailer from "nodemailer";
import { APP_NAME } from "@/lib/site";
import { logger } from "@/lib/logger";

/**
 * Outgoing email over SMTP (server only; the password never reaches the browser).
 *
 *   SMTP_HOST       e.g. smtp.gmail.com (locally: 127.0.0.1, Mailpit on port 54325)
 *   SMTP_PORT       465 (TLS) or 587 (STARTTLS); default 465
 *   SMTP_USER       login, e.g. the Gmail address (leave empty for Mailpit)
 *   SMTP_PASSWORD   e.g. a Gmail app password
 *   SMTP_FROM       sender address; defaults to SMTP_USER
 *
 * When SMTP_HOST is unset, nothing is sent and callers say so honestly.
 */
export type SendResult = { sent: true } | { sent: false; reason: "not_configured" | "failed" };

type Mail = { to: string; subject: string; text: string; html: string };

function config() {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER?.trim() || undefined;
  const from = process.env.SMTP_FROM?.trim() || user;
  if (!from) return null;
  return { host, port, user, pass: process.env.SMTP_PASSWORD, from };
}

export function isMailConfigured(): boolean {
  return config() !== null;
}

let cached: { key: string; transport: ReturnType<typeof nodemailer.createTransport> } | null = null;

export async function sendMail(mail: Mail): Promise<SendResult> {
  const c = config();
  if (!c) return { sent: false, reason: "not_configured" };
  const key = `${c.host}:${c.port}:${c.user ?? ""}`;
  if (!cached || cached.key !== key) {
    cached = {
      key,
      transport: nodemailer.createTransport({
        host: c.host,
        port: c.port,
        secure: c.port === 465,
        auth: c.user ? { user: c.user, pass: c.pass ?? "" } : undefined,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
        disableFileAccess: true,
        disableUrlAccess: true,
      }),
    };
  }
  try {
    await cached.transport.sendMail({ from: { name: APP_NAME, address: c.from }, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
    return { sent: true };
  } catch (err) {
    // Log the SMTP error type only: never the recipient, password or body.
    const e = err as { code?: string; responseCode?: number };
    logger.warn("mail.send_failed", { code: e.code, responseCode: e.responseCode });
    return { sent: false, reason: "failed" };
  }
}
