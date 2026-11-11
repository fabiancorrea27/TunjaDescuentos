import { describe, expect, it } from "vitest";

import { formatDue } from "@/lib/dates";

describe("formatDue", () => {
  it("names the last day", () => {
    expect(formatDue(0)).toBe("Vence hoy");
  });

  it("names the next day", () => {
    expect(formatDue(1)).toBe("Vence mañana");
  });

  it("counts the remaining days", () => {
    expect(formatDue(5)).toBe("Vence en 5 días");
  });
});
