import { afterEach, describe, expect, it, vi } from "vitest";

const originalDirectUrl = process.env.DIRECT_URL;
const originalDatabaseUrl = process.env.DATABASE_URL;

async function loadDatasourceUrl() {
  vi.resetModules();
  const config = (await import("../../prisma.config")).default;
  return config.datasource?.url;
}

describe("Prisma CLI datasource URL", () => {
  afterEach(() => {
    if (originalDirectUrl === undefined) {
      delete process.env.DIRECT_URL;
    } else {
      process.env.DIRECT_URL = originalDirectUrl;
    }
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    vi.resetModules();
  });

  it("prefers DIRECT_URL for Prisma CLI and Migrate", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@pooled.example/neondb";
    process.env.DIRECT_URL = "postgresql://user:pass@direct.example/neondb";

    await expect(loadDatasourceUrl()).resolves.toBe(
      "postgresql://user:pass@direct.example/neondb",
    );
  });

  it("falls back to DATABASE_URL when DIRECT_URL is unset", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@local.example/ofertas";
    delete process.env.DIRECT_URL;

    await expect(loadDatasourceUrl()).resolves.toBe(
      "postgresql://user:pass@local.example/ofertas",
    );
  });

  it("falls back to DATABASE_URL when DIRECT_URL is empty", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@local.example/ofertas";
    process.env.DIRECT_URL = "";

    await expect(loadDatasourceUrl()).resolves.toBe(
      "postgresql://user:pass@local.example/ofertas",
    );
  });
});
