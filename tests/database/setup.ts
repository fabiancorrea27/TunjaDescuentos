import { spawnSync } from "node:child_process";

// Pinned to IPv4: the Prisma CLI resolves localhost to ::1 and fails with P3025
// against this container. Setting it on process.env reaches the test workers too.
const url = (
  process.env.DATABASE_URL_TEST ??
  "postgresql://postgres:postgres@localhost:5434/ofertas?schema=public"
).replace("localhost", "127.0.0.1");

function run(command: string, args: string[]): void {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, DATABASE_URL: url },
  });

  if (result.status !== 0) {
    throw new Error(`Failed: ${command} ${args.join(" ")}`);
  }
}

export default function setup(): void {
  run("docker", ["compose", "up", "-d", "--wait", "db-test"]);
  run("npx", ["prisma", "migrate", "deploy"]);
  process.env.DATABASE_URL = url;
}
