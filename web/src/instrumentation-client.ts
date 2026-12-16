// Error monitoring in the browser (D-042). Does nothing unless NEXT_PUBLIC_SENTRY_DSN is set.
// Reports go to /monitoring on this site (see next.config.ts), so the CSP needs no change.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/monitoring";

Sentry.init(sentryOptions());

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
