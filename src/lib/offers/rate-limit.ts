import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS = 3;

// Fixed-window counter in the rateLimit table: one row per IP per hour, so a
// restart or a second Vercel instance cannot reset the count.
export async function consumeSubmission(ip: string): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / WINDOW_MS);
  const key = `submit-offer:${ip}:${windowStart}`;

  const row = await prisma.rateLimit.upsert({
    where: { key },
    create: { id: crypto.randomUUID(), key, count: 1, lastRequest: Date.now() },
    update: { count: { increment: 1 }, lastRequest: Date.now() },
    select: { count: true },
  });

  return row.count <= MAX_SUBMISSIONS;
}

export async function pruneSubmissionWindows(ip: string, now: number) {
  const current = Math.floor(now / WINDOW_MS);

  await prisma.rateLimit.deleteMany({
    where: { key: { startsWith: `submit-offer:${ip}:`, not: `submit-offer:${ip}:${current}` } },
  });
}
