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

// E2E_ENV pins 127.0.0.1 because the Prisma CLI resolves `localhost` to ::1 and
// fails with P1001 against this container. Seeding runs through `tsx`: Playwright
// loads this file as CommonJS and the Prisma client is an ES module.
const cliUrl = E2E_ENV.DATABASE_URL;

export default async function setup(): Promise<void> {
  run("docker", ["compose", "up", "-d", "--wait", "db-test"]);
  run("npx", ["prisma", "migrate", "deploy"], { DATABASE_URL: cliUrl });
  run("npx", ["tsx", "prisma/seed-admin.ts"]);
  run("npx", ["tsx", "tests/e2e/fixtures.ts"]);
}
