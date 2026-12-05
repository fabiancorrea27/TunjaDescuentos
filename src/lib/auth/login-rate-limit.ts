import { createHash } from "node:crypto";

import { prisma } from "@/lib/db";

// Five attempts per ten minutes, matching what src/lib/auth/config.ts intends.
// The key is hashed so a raw address is not stored for every admin attempt.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function windowStart(now: number): number {
  return Math.floor(now / WINDOW_MS);
}

function keyFor(email: string, ip: string, window: number): string {
  const digest = createHash("sha256")
    .update(`${email.trim().toLowerCase()}|${ip}`)
    .digest("hex")
    .slice(0, 32);

  return `admin-sign-in:${digest}:${window}`;
}

// Better Auth's rate limiter is router middleware, and the router only exists
// inside auth.handler(). The panel signs in through auth.api.signInEmail, which
// dispatches straight to the endpoint and never enters the router, so the
// configured limit never applied to the only login the product offers. The
// count has to happen here.
export async function consumeSignInAttempt(
  email: string,
  ip: string,
): Promise<boolean> {
  const key = keyFor(email, ip, windowStart(Date.now()));

  const row = await prisma.rateLimit.upsert({
    where: { key },
    create: { id: crypto.randomUUID(), key, count: 1, lastRequest: Date.now() },
    update: { count: { increment: 1 }, lastRequest: Date.now() },
    select: { count: true },
  });

  return row.count <= MAX_ATTEMPTS;
}

// A successful sign-in wipes the window, so a legitimate admin is not locked
// out by their own typos followed by the right password.
export async function clearSignInAttempts(
  email: string,
  ip: string,
): Promise<void> {
  await prisma.rateLimit.deleteMany({
    where: { key: keyFor(email, ip, windowStart(Date.now())) },
  });
}
