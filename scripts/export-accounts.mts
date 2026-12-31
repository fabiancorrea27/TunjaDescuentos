import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import {
  formatAccountsFile,
  groupAccountsByCity,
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
    select: { account: true, cityId: true },
  });

  const groups = groupAccountsByCity(rows);
  const total = groups.reduce((sum, group) => sum + group.accounts.length, 0);

  if (total === 0) {
    throw new Error(
      "No approved restaurants have an account; the file was left untouched.",
    );
  }

  const target =
    process.argv[2] === undefined
      ? fileURLToPath(new URL("../accounts.local.txt", import.meta.url))
      : resolve(process.cwd(), process.argv[2]);

  await writeFile(target, formatAccountsFile(groups), "utf8");
  console.log(`${total} accounts written to ${target}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
