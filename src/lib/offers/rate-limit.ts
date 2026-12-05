import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS = 3;

function keyFor(ip: string, window: number): string {
  return `submit-offer:${ip}:${window}`;
}

// Fixed-window counter in the rateLimit table: one row per IP per hour, so a
// restart or a second Vercel instance cannot reset the count.
export async function consumeSubmission(ip: string): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / WINDOW_MS);

  const row = await prisma.rateLimit.upsert({
    where: { key: keyFor(ip, windowStart) },
    create: {
      id: crypto.randomUUID(),
      key: keyFor(ip, windowStart),
      count: 1,
      lastRequest: Date.now(),
    },
    update: { count: { increment: 1 }, lastRequest: Date.now() },
    select: { count: true },
  });

  return row.count <= MAX_SUBMISSIONS;
}

// Only this address's own expired windows are removed, and the keys are
// enumerated rather than matched by prefix. The key joins its parts with ':',
// and an IPv6 address contains ':', so a prefix such as `submit-offer:2001:db8:`
// also matched other clients' counters and deleted them, resetting their quota.
export async function pruneSubmissionWindows(ip: string, now: number) {
  const current = Math.floor(now / WINDOW_MS);

  await prisma.rateLimit.deleteMany({
    where: { key: { in: [keyFor(ip, current - 1), keyFor(ip, current - 2)] } },
  });
}
