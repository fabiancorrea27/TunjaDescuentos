import { createHash } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import {
  clearSignInAttempts,
  consumeSignInAttempt,
} from "@/lib/auth/login-rate-limit";
import {
  consumeIngestRequest,
  consumeRestaurantSubmission,
  consumeSubmission,
  pruneIngestWindows,
  pruneRestaurantSubmissionWindows,
  pruneSubmissionWindows,
} from "@/lib/offers/rate-limit";

const email = "admin@example.test";
const ip = "203.0.113.7";

beforeEach(async () => {
  await prisma.rateLimit.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// Better Auth's limiter is router middleware and the panel signs in through the
// programmatic API, so this counter is the only thing bounding admin password
// guesses: it has to stop the sixth attempt.
describe("consumeSignInAttempt", () => {
  it("allows five attempts in a window and refuses the sixth", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect(await consumeSignInAttempt(email, ip)).toBe(true);
    }

    expect(await consumeSignInAttempt(email, ip)).toBe(false);
  });

  it("counts per address, so one caller cannot lock out another", async () => {
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      await consumeSignInAttempt(email, ip);
    }

    expect(await consumeSignInAttempt(email, "198.51.100.4")).toBe(true);
  });

  it("normalises the email, so case cannot reset the counter", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await consumeSignInAttempt(email, ip);
    }

    expect(await consumeSignInAttempt("  ADMIN@Example.TEST ", ip)).toBe(false);
  });

  it("clears the window after a successful sign-in", async () => {
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      await consumeSignInAttempt(email, ip);
    }

    await clearSignInAttempts(email, ip);

    expect(await consumeSignInAttempt(email, ip)).toBe(true);
  });

  it("does not store the raw address in the key", async () => {
    await consumeSignInAttempt(email, ip);

    const rows = await prisma.rateLimit.findMany({ select: { key: true } });

    expect(rows).toHaveLength(1);
    expect(rows[0].key).not.toContain(ip);
    expect(rows[0].key).toMatch(/^admin-sign-in:[0-9a-f]{32}:\d+$/);
  });
});

// The prune used to delete by a `startsWith` prefix, and an IPv6 address
// contains ':', so the prefix crossed into other clients' keys and reset their
// quota.
describe("pruneSubmissionWindows", () => {
  const hour = 60 * 60 * 1000;

  it("removes only this address's own expired windows", async () => {
    const now = Date.now();
    const current = Math.floor(now / hour);

    await prisma.rateLimit.deleteMany();
    for (const window of [current - 2, current - 1, current]) {
      await prisma.rateLimit.create({
        data: {
          id: `${ip}-${window}`,
          key: `submit-offer:${ip}:${window}`,
          count: 3,
          lastRequest: now,
        },
      });
    }

    await pruneSubmissionWindows(ip, now);

    const left = await prisma.rateLimit.findMany({ select: { key: true } });

    expect(left.map((row) => row.key)).toEqual([`submit-offer:${ip}:${current}`]);
  });

  it("does not delete another client's counter whose address extends an IPv6 prefix", async () => {
    const now = Date.now();
    const current = Math.floor(now / hour);
    const attacker = "2001:db8";
    const victim = "2001:db8:9f2c:0:17::5";

    await prisma.rateLimit.deleteMany();
    await prisma.rateLimit.createMany({
      data: [
        {
          id: "a",
          key: `submit-offer:${attacker}:${current}`,
          count: 1,
          lastRequest: now,
        },
        {
          id: "v",
          key: `submit-offer:${victim}:${current}`,
          count: 3,
          lastRequest: now,
        },
      ],
    });

    await pruneSubmissionWindows(attacker, now);

    const victimRow = await prisma.rateLimit.findUnique({
      where: { key: `submit-offer:${victim}:${current}` },
    });

    // The victim is at the cap; losing this row would hand them a fresh quota.
    expect(victimRow).not.toBeNull();
    expect(victimRow?.count).toBe(3);
  });
});

describe("consumeSubmission", () => {
  it("allows three submissions per window and refuses the fourth", async () => {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      expect(await consumeSubmission(ip)).toBe(true);
    }

    expect(await consumeSubmission(ip)).toBe(false);
  });
});

describe("consumeRestaurantSubmission", () => {
  it("allows three proposals per window and refuses the fourth", async () => {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      expect(await consumeRestaurantSubmission(ip)).toBe(true);
    }

    expect(await consumeRestaurantSubmission(ip)).toBe(false);
  });

  // One bucket per form: filling the offer form must not use up the restaurant
  // form's quota.
  it("counts separately from offer submissions", async () => {
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await consumeSubmission(ip);
    }

    expect(await consumeSubmission(ip)).toBe(false);
    expect(await consumeRestaurantSubmission(ip)).toBe(true);
  });
});

describe("pruneRestaurantSubmissionWindows", () => {
  const hour = 60 * 60 * 1000;

  it("removes only this bucket's own expired windows", async () => {
    const now = Date.now();
    const current = Math.floor(now / hour);

    await prisma.rateLimit.createMany({
      data: [
        {
          id: "restaurant-old",
          key: `submit-restaurant:${ip}:${current - 1}`,
          count: 2,
          lastRequest: now,
        },
        {
          id: "restaurant-current",
          key: `submit-restaurant:${ip}:${current}`,
          count: 1,
          lastRequest: now,
        },
        {
          id: "offer-current",
          key: `submit-offer:${ip}:${current}`,
          count: 3,
          lastRequest: now,
        },
      ],
    });

    await pruneRestaurantSubmissionWindows(ip, now);

    const left = (
      await prisma.rateLimit.findMany({ select: { key: true } })
    )
      .map((row) => row.key)
      .sort();

    expect(left).toEqual([
      `submit-offer:${ip}:${current}`,
      `submit-restaurant:${ip}:${current}`,
    ]);
  });
});

describe("consumeIngestRequest", () => {
  const token = "ingest-token-long-enough-to-be-a-secret";
  const otherToken = "another-ingest-token-long-enough-to-pass";

  it("allows sixty requests in a window and refuses the sixty-first", async () => {
    for (let attempt = 1; attempt <= 60; attempt += 1) {
      expect(await consumeIngestRequest(token)).toBe(true);
    }

    expect(await consumeIngestRequest(token)).toBe(false);
  });

  it("counts tokens separately, so one caller cannot lock out another", async () => {
    for (let attempt = 1; attempt <= 61; attempt += 1) {
      await consumeIngestRequest(token);
    }

    expect(await consumeIngestRequest(otherToken)).toBe(true);
  });

  it("does not store the raw token in the key", async () => {
    await consumeIngestRequest(token);

    const rows = await prisma.rateLimit.findMany({ select: { key: true } });

    expect(rows).toHaveLength(1);
    expect(rows[0].key).not.toContain(token);
    expect(rows[0].key).toMatch(/^ingest:[0-9a-f]{32}:\d+$/);
  });
});

describe("pruneIngestWindows", () => {
  const hour = 60 * 60 * 1000;
  const token = "ingest-token-long-enough-to-be-a-secret";
  const otherToken = "another-ingest-token-long-enough-to-pass";

  function keyFor(value: string, window: number): string {
    const digest = createHash("sha256").update(value).digest("hex").slice(0, 32);
    return `ingest:${digest}:${window}`;
  }

  it("removes only this token's own expired windows", async () => {
    const now = Date.now();
    const current = Math.floor(now / hour);

    await prisma.rateLimit.createMany({
      data: [
        {
          id: "ingest-old",
          key: keyFor(token, current - 1),
          count: 2,
          lastRequest: now,
        },
        {
          id: "ingest-current",
          key: keyFor(token, current),
          count: 1,
          lastRequest: now,
        },
        {
          id: "other-old",
          key: keyFor(otherToken, current - 1),
          count: 3,
          lastRequest: now,
        },
      ],
    });

    await pruneIngestWindows(token, now);

    const left = (
      await prisma.rateLimit.findMany({ select: { key: true } })
    )
      .map((row) => row.key)
      .sort();

    expect(left).toEqual([
      keyFor(otherToken, current - 1),
      keyFor(token, current),
    ].sort());
  });
});
