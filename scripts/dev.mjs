import { existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { connect } from "node:net";

const PORT = 3000;
const HOST = "localhost";

// A connect attempt rather than a bind: next dev listens on IPv6 (::) while a
// bind on 127.0.0.1 would still succeed, so the bind test misses it.
function isPortBusy(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.setTimeout(1000);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });

  if (result.status !== 0) {
    console.error(`Falló: ${command} ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

// Turbopack writes dev output into the same .next that `next build` uses, so a
// dev server over a production build serves a mixed stylesheet. Dropping .next is
// the only reliable way back, and it costs one recompile.
function wipeMixedBuild() {
  if (!existsSync(".next/BUILD_ID")) {
    return;
  }

  console.log("Limpiando .next: quedó mezclado con un build de producción.");
  rmSync(".next", { recursive: true, force: true });
}

if (await isPortBusy(PORT, HOST)) {
  console.error(
    `El puerto ${PORT} ya está ocupado. Cierra ese servidor (Ctrl+C) y vuelve a correr el stack.`,
  );
  process.exit(1);
}

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

wipeMixedBuild();

run("docker", ["compose", "up", "-d", "--wait", "db"]);
run("npx", ["prisma", "migrate", "deploy"]);
run("npx", ["tsx", "prisma/seed.ts"]);
run("npx", ["tsx", "prisma/seed-admin.ts"]);
// Some shells export NODE_ENV=production. Next dev then evaluates next.config as
// production while still serving React's development build, which trips over the
// missing 'unsafe-eval' in the CSP. Pin the dev server to development.
run("npm", ["run", "dev"], { NODE_ENV: "development" });
