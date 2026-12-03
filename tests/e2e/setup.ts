import { spawnSync } from "node:child_process";

import { E2E_ENV } from "../../playwright.config";

function run(command: string, args: string[], env: Record<string, string> = {}): void {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...E2E_ENV, ...env },
  });

  if (result.status !== 0) {
    throw new Error(`Failed: ${command} ${args.join(" ")}`);
  }
}

// Same IPv4 pin as the database suite: the Prisma CLI resolves localhost to ::1
// and fails with P3025 against this container. The seed script itself uses the
// driver, which is happy with either.
const cliUrl = E2E_ENV.DATABASE_URL.replace("localhost", "127.0.0.1");

// Seeding goes through `tsx` in a child process: Playwright loads this file as
// CommonJS and the generated Prisma client is an ES module.
export default async function setup(): Promise<void> {
  run("docker", ["compose", "up", "-d", "--wait", "db-test"]);
  run("npx", ["prisma", "migrate", "deploy"], { DATABASE_URL: cliUrl });
  run("npx", ["tsx", "prisma/seed-admin.ts"]);
  run("npx", ["tsx", "tests/e2e/fixtures.ts"]);
}
