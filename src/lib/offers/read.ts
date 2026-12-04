import * as Sentry from "@sentry/nextjs";

import { errorFields, logEvent } from "@/lib/log";

export async function readOrUnavailable<T>(
  read: () => Promise<T>,
): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "offer_read.failed", {
      error: errorFields(error),
    });
    return null;
  }
}
