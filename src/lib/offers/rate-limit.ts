import { createHash } from "node:crypto";

import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS = 3;
const MAX_INGEST_REQUESTS = 60;

// A bucket per public form: an offer and a restaurant submission are counted
// separately, so filling one does not use up the other.
function keyFor(bucket: string, identity: string, window: number): string {
  return `${bucket}:${identity}:${window}`;
}

function ingestIdentity(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 32);
}

// Fixed-window counter in the rateLimit table: one row per identity per bucket
// per hour, so a restart or a second Vercel instance cannot reset the count.
async function consume(
  bucket: string,
  identity: string,
  max: number,
): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / WINDOW_MS);

  const row = await prisma.rateLimit.upsert({
    where: { key: keyFor(bucket, identity, windowStart) },
    create: {
      id: crypto.randomUUID(),
      key: keyFor(bucket, identity, windowStart),
      count: 1,
      lastRequest: Date.now(),
    },
    update: { count: { increment: 1 }, lastRequest: Date.now() },
    select: { count: true },
  });

  return row.count <= max;
}

// Only this identity's own expired windows are removed, enumerated rather than
// matched by prefix: the key joins its parts with ':', which an IPv6 address
// contains, so a prefix also deleted other clients' counters.
async function prune(
  bucket: string,
  identity: string,
  now: number,
): Promise<void> {
  const current = Math.floor(now / WINDOW_MS);

  await prisma.rateLimit.deleteMany({
    where: {
      key: {
        in: [
          keyFor(bucket, identity, current - 1),
          keyFor(bucket, identity, current - 2),
        ],
      },
    },
  });
}

export async function consumeSubmission(ip: string): Promise<boolean> {
  return consume("submit-offer", ip, MAX_SUBMISSIONS);
}

export async function pruneSubmissionWindows(
  ip: string,
  now: number,
): Promise<void> {
  return prune("submit-offer", ip, now);
}

export async function consumeRestaurantSubmission(
  ip: string,
): Promise<boolean> {
  return consume("submit-restaurant", ip, MAX_SUBMISSIONS);
}

export async function pruneRestaurantSubmissionWindows(
  ip: string,
  now: number,
): Promise<void> {
  return prune("submit-restaurant", ip, now);
}

export async function consumeIngestRequest(token: string): Promise<boolean> {
  return consume("ingest", ingestIdentity(token), MAX_INGEST_REQUESTS);
}

export async function pruneIngestWindows(
  token: string,
  now: number,
): Promise<void> {
  return prune("ingest", ingestIdentity(token), now);
}
