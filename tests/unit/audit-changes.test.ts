import { describe, expect, it } from "vitest";

import { changedFields } from "@/lib/audit/changes";

describe("changedFields", () => {
  it("lists only the fields that differ", () => {
    expect(
      changedFields(
        { moderation: "pending", reviewedBy: null },
        { moderation: "approved", reviewedBy: "admin@example.com" },
      ),
    ).toEqual([
      { field: "moderation", from: "pending", to: "approved" },
      { field: "reviewedBy", from: "—", to: "admin@example.com" },
    ]);
  });

  it("leaves out a field that kept its value", () => {
    const changes = changedFields(
      { moderation: "pending", reviewedAt: null },
      { moderation: "approved", reviewedAt: null },
    );

    expect(changes.map((change) => change.field)).toEqual(["moderation"]);
  });

  it("shows a field that appeared after the change", () => {
    expect(changedFields({}, { moderation: "approved" })).toEqual([
      { field: "moderation", from: "—", to: "approved" },
    ]);
  });

  it("has nothing to show when the snapshots are equal", () => {
    expect(
      changedFields({ moderation: "approved" }, { moderation: "approved" }),
    ).toEqual([]);
  });

  it("returns nothing rather than crashing when a snapshot is missing", () => {
    expect(changedFields(null, { moderation: "approved" })).toEqual([]);
    expect(changedFields({ moderation: "approved" }, undefined)).toEqual([]);
  });

  it("formats a timestamp instead of pasting the ISO string", () => {
    const [change] = changedFields(
      { reviewedAt: null },
      { reviewedAt: "2026-12-01T17:07:45.171Z" },
    );

    expect(change?.from).toBe("—");
    expect(change?.to).not.toContain("T17:");
    expect(change?.to).toMatch(/2026/);
  });
});
