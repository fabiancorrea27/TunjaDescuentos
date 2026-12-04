import { timingSafeEqual } from "node:crypto";

import * as Sentry from "@sentry/nextjs";

import { env } from "@/lib/env";
import { errorFields, logEvent } from "@/lib/log";
import { ingestOffers } from "@/lib/offers/ingest";
import {
  duplicateShortcodes,
  ingestPayload,
} from "@/lib/offers/ingest-payload";

export const instant = false;

function tokenMatches(given: string | null): boolean {
  // env.ts makes INGEST_TOKEN required at startup, so an empty value here means
  // someone bypassed validation, not a deployment without a token.
  const expected = env.INGEST_TOKEN;
  if (!given) {
    return false;
  }

  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  // timingSafeEqual throws on different lengths, and the length itself is not
  // a secret worth leaking, so compare that first.
  return a.length === b.length && timingSafeEqual(a, b);
}

function bearer(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }
  return request.headers.get("x-ingest-token");
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  if (!tokenMatches(bearer(request))) {
    logEvent("warn", "ingest.unauthorized", { status: 401 });
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    logEvent("warn", "ingest.invalid_json", { status: 400 });
    return Response.json({ error: "Body is not valid JSON." }, { status: 400 });
  }

  const parsed = ingestPayload.safeParse(body);
  if (!parsed.success) {
    logEvent("warn", "ingest.invalid_payload", {
      status: 400,
      issues: parsed.error.issues.map((issue) => issue.path.join(".")),
    });
    return Response.json(
      {
        error: "Invalid payload.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const repeated = duplicateShortcodes(parsed.data.offers);
  if (repeated.length > 0) {
    logEvent("warn", "ingest.repeated_shortcode", {
      status: 400,
      shortcodes: repeated,
    });
    return Response.json(
      { error: "Repeated shortcode.", shortcodes: repeated },
      { status: 400 },
    );
  }

  try {
    const result = await ingestOffers(parsed.data.offers);
    logEvent("info", "ingest.stored", {
      status: 202,
      sent: parsed.data.offers.length,
      accepted: result.accepted,
      rejected: result.rejected,
      durationMs: Date.now() - startedAt,
    });
    return Response.json(result, { status: 202 });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "ingest.failed", {
      status: 500,
      sent: parsed.data.offers.length,
      durationMs: Date.now() - startedAt,
      error: errorFields(error),
    });
    return Response.json(
      { error: "Could not store the offers." },
      { status: 500 },
    );
  }
}
