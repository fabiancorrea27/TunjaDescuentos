import { describe, expect, it, vi } from "vitest";

import { readOrUnavailable } from "@/lib/offers/read";

describe("readOrUnavailable", () => {
  it("returns the value when the read works", async () => {
    await expect(readOrUnavailable(async () => 42)).resolves.toBe(42);
  });

  it("returns null and logs when the read fails", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("database is down");

    const result = await readOrUnavailable(async () => {
      throw error;
    });

    expect(result).toBeNull();
    expect(logged).toHaveBeenCalledWith("offer read failed", error);
    logged.mockRestore();
  });
});
