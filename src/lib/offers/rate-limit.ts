import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS = 3;

// A bucket per public form: an offer and a restaurant submission are counted
// separately, so filling one does not use up the other.
function keyFor(bucket: string, ip: string, window: number): string {
  return `${bucket}:${ip}:${window}`;
}

// Fixed-window counter in the rateLimit table: one row per IP per bucket per
// hour, so a restart or a second Vercel instance cannot reset the count.
async function consume(bucket: string, ip: string): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / WINDOW_MS);

  const row = await prisma.rateLimit.upsert({
    where: { key: keyFor(bucket, ip, windowStart) },
    create: {
      id: crypto.randomUUID(),
      key: keyFor(bucket, ip, windowStart),
      count: 1,
      lastRequest: Date.now(),
    },
    update: { count: { increment: 1 }, lastRequest: Date.now() },
    select: { count: true },
  });

  return row.count <= MAX_SUBMISSIONS;
}

// Only this address's own expired windows are removed, enumerated rather than
// matched by prefix: the key joins its parts with ':', which an IPv6 address
// contains, so a prefix also deleted other clients' counters.
async function prune(bucket: string, ip: string, now: number): Promise<void> {
  const current = Math.floor(now / WINDOW_MS);

  await prisma.rateLimit.deleteMany({
    where: {
      key: {
        in: [
          keyFor(bucket, ip, current - 1),
          keyFor(bucket, ip, current - 2),
        ],
      },
    },
  });
}

export async function consumeSubmission(ip: string): Promise<boolean> {
  return consume("submit-offer", ip);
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
  return consume("submit-restaurant", ip);
}

export async function pruneRestaurantSubmissionWindows(
  ip: string,
  now: number,
): Promise<void> {
  return prune("submit-restaurant", ip, now);
}
