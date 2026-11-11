import { defineConfig } from "prisma/config";

// process.env instead of the env() helper: validate and generate must not
// require a database URL, only the migrate commands do.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
    // Replay target for `migrate diff` and `migrate dev`: the throwaway
    // container on 5434, never the database the app is using.
    shadowDatabaseUrl: process.env.DATABASE_URL_TEST,
  },
});
