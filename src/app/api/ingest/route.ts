import { timingSafeEqual } from "node:crypto";

import * as Sentry from "@sentry/nextjs";

import { env } from "@/lib/env";
import { errorFields, logEvent } from "@/lib/log";
import { ingestOffers } from "@/lib/offers/ingest";
import {
  duplicateShortcodes,
  ingestPayload,
} from "@/lib/offers/ingest-payload";
import {
  consumeIngestRequest,
  pruneIngestWindows,
} from "@/lib/offers/rate-limit";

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

// The array cap bounds how many offers arrive, not how large the request is. 2 MB
// covers the largest legitimate payload (200 offers at the contract limit is
// about 1.1 MB) and refuses the rest while it is still arriving.
const MAX_BODY_BYTES = 2 * 1024 * 1024;

class BodyTooLarge extends Error {}
class InvalidJson extends Error {}

async function readJson(request: Request): Promise<unknown> {
  // A declared length is a cheap early refusal, but it is caller-supplied, so
  // the stream is metered as well.
  const declared = Number(request.headers.get("content-length"));

  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    throw new BodyTooLarge();
  }

  if (request.body === null) {
    throw new InvalidJson();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        // Stop reading instead of buffering the rest of an oversized body.
        await reader.cancel();
        throw new BodyTooLarge();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new InvalidJson();
  }
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  const token = bearer(request);
  if (token === null || !tokenMatches(token)) {
    logEvent("warn", "ingest.unauthorized", { status: 401 });
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    if (!(await consumeIngestRequest(token))) {
      logEvent("warn", "ingest.throttled", { status: 429 });
      return Response.json({ error: "Too many ingest requests." }, { status: 429 });
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "ingest.throttle_failed", {
      status: 503,
      error: errorFields(error),
    });
    return Response.json(
      { error: "Could not process the request." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      logEvent("warn", "ingest.body_too_large", {
        status: 413,
        limitBytes: MAX_BODY_BYTES,
      });
      return Response.json(
        { error: `Body exceeds ${MAX_BODY_BYTES} bytes.` },
        { status: 413 },
      );
    }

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
    await pruneIngestWindows(token, Date.now()).catch((error: unknown) => {
      Sentry.captureException(error);
      logEvent("error", "ingest.prune_failed", {
        error: errorFields(error),
      });
    });
    logEvent("info", "ingest.stored", {
      status: 202,
      sent: parsed.data.offers.length,
      accepted: result.accepted,
      updated: result.updated,
      conflicts: result.conflicts,
      rejected: result.rejected,
      // Named so an operator can add the missing restaurants without guessing
      // which account a re-run is waiting on.
      unknownAccounts: result.unknownAccounts,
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
