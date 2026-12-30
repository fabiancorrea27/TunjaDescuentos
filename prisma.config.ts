import { defineConfig } from "prisma/config";

// process.env instead of the env() helper: validate and generate must not
// require a database URL, only the migrate commands do.
// The app keeps using DATABASE_URL (pooled on Vercel); Prisma CLI and Migrate
// prefer the direct DIRECT_URL and fall back to DATABASE_URL when it is unset.
const directUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || "";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: directUrl,
    // Replay target for `migrate diff` and `migrate dev`: the throwaway
    // container on 5434, never the database the app is using.
    shadowDatabaseUrl: process.env.DATABASE_URL_TEST,
  },
});
