import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import {
  formatAccountsFile,
  normalizeAccounts,
} from "../src/lib/restaurants/accounts";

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

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: required("DATABASE_URL") }),
});

async function main(): Promise<void> {
  const rows = await prisma.restaurant.findMany({
    where: {
      account: { not: null },
      moderation: "approved",
      archivedAt: null,
    },
    select: { account: true },
  });

  const accounts = normalizeAccounts(rows.map((row) => row.account));

  if (accounts.length === 0) {
    throw new Error(
      "No approved restaurants have an account; the file was left untouched.",
    );
  }

  const target =
    process.argv[2] === undefined
      ? fileURLToPath(new URL("../accounts.local.txt", import.meta.url))
      : resolve(process.cwd(), process.argv[2]);

  await writeFile(target, formatAccountsFile(accounts), "utf8");
  console.log(`${accounts.length} accounts written to ${target}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
