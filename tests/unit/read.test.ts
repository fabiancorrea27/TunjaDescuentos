import { describe, expect, it, vi } from "vitest";

import { readOrUnavailable } from "@/lib/offers/read";

describe("readOrUnavailable", () => {
  it("returns the value when the read works", async () => {
    await expect(readOrUnavailable(async () => 42)).resolves.toBe(42);
  });

  it("returns null and logs when the read fails", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await readOrUnavailable(async () => {
      throw new Error("database is down");
    });

    expect(result).toBeNull();
    expect(JSON.parse(logged.mock.calls[0][0] as string)).toMatchObject({
      level: "error",
      event: "offer_read.failed",
      error: { name: "Error", message: "database is down" },
    });
    logged.mockRestore();
  });
});
