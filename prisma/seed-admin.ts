import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";

import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";

import { PrismaClient } from "../src/generated/prisma/client";

// tsx does not read .env the way `next dev` does. Load it, but let the shell win
// so a seeded production admin can be pointed at Neon without editing the file.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

function required(name: string): string {
  const value = process.env[name];

  if (value === undefined || value === "") {
    throw new Error(`${name} is not set. See .env.example.`);
  }

  return value;
}

const email = required("ADMIN_EMAIL").trim().toLowerCase();
const password = required("ADMIN_PASSWORD");
const updatePassword = process.argv.includes("--update-password");

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  throw new Error("ADMIN_EMAIL is not an email address.");
}

if (password.length < 12) {
  throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: required("DATABASE_URL") }),
});

async function main(): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { email } });

  const user =
    existing ??
    (await prisma.user.create({
      data: { id: randomUUID(), name: "Administrador", email },
    }));

  const credential = await prisma.account.findFirst({
    where: { providerId: "credential", accountId: user.id },
  });

  if (credential === null) {
    await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: await hashPassword(password),
      },
    });
    console.log(
      existing === null
        ? `admin: created ${email}`
        : `admin: credential added for ${email}`,
    );
    return;
  }

  if (updatePassword) {
    await prisma.account.update({
      where: { id: credential.id },
      data: { password: await hashPassword(password) },
    });
    console.log(`admin: password updated for ${email}`);
    return;
  }

  console.log(`admin: ${email} already exists, password left untouched`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
