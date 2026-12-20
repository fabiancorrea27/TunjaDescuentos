import { spawnSync } from "node:child_process";

import { verifyPassword } from "better-auth/crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";

const email = "security-admin-test@ofertastunja.test";
const firstPassword = "first-strong-password";
const secondPassword = "second-strong-password";

function runAdmin(args: string[], password: string): void {
  const result = spawnSync("npx", ["tsx", "prisma/seed-admin.ts", ...args], {
    stdio: "pipe",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
    },
  });

  if (result.status !== 0) {
    throw new Error(`seed-admin failed: ${String(result.stderr)}`);
  }
}

async function storedPassword(): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const account = await prisma.account.findFirstOrThrow({
    where: { providerId: "credential", accountId: user.id },
  });

  if (account.password === null) {
    throw new Error("credential has no password");
  }

  return account.password;
}

async function removeTestAdmin(): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user !== null) {
    await prisma.account.deleteMany({ where: { userId: user.id } });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
}

beforeEach(removeTestAdmin);

afterAll(async () => {
  await removeTestAdmin();
  await prisma.$disconnect();
});

describe("prisma/seed-admin.ts", () => {
  it("creates the admin with a hashed password", async () => {
    runAdmin([], firstPassword);

    const hash = await storedPassword();

    expect(hash).not.toBe(firstPassword);
    expect(await verifyPassword({ hash, password: firstPassword })).toBe(true);
  });

  it("leaves the password untouched on a normal re-run", async () => {
    runAdmin([], firstPassword);
    const before = await storedPassword();

    runAdmin([], secondPassword);

    expect(await storedPassword()).toBe(before);
  });

  it("rotates the password with --update-password", async () => {
    runAdmin([], firstPassword);

    runAdmin(["--update-password"], secondPassword);

    const hash = await storedPassword();
    expect(await verifyPassword({ hash, password: secondPassword })).toBe(true);
    expect(await verifyPassword({ hash, password: firstPassword })).toBe(false);
  });
});
