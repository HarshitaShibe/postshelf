// Error monitoring on the server and edge (D-042). Does nothing unless NEXT_PUBLIC_SENTRY_DSN is set.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/monitoring";

export function register() {
  Sentry.init(sentryOptions());
}

// Errors thrown while rendering pages, in route handlers and server actions.
export const onRequestError = Sentry.captureRequestError;
