import { timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";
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
  if (!tokenMatches(bearer(request))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body is not valid JSON." }, { status: 400 });
  }

  const parsed = ingestPayload.safeParse(body);
  if (!parsed.success) {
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
    return Response.json(
      { error: "Repeated shortcode.", shortcodes: repeated },
      { status: 400 },
    );
  }

  try {
    const result = await ingestOffers(parsed.data.offers);
    return Response.json(result, { status: 202 });
  } catch (error) {
    console.error("ingest failed", error);
    return Response.json(
      { error: "Could not store the offers." },
      { status: 500 },
    );
  }
}
