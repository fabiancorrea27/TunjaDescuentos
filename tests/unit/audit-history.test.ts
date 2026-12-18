import { beforeEach, describe, expect, it, vi } from "vitest";

const count = vi.fn();
const findMany = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: { auditLog: { count, findMany } },
}));

const { auditHistory } = await import("@/lib/audit/log");

beforeEach(() => {
  count.mockReset();
  findMany.mockReset();
  findMany.mockResolvedValue([]);
});

describe("auditHistory", () => {
  it("reads one page at the database, newest first", async () => {
    count.mockResolvedValue(75);

    const result = await auditHistory(2, 50);

    expect(count).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: 50,
        take: 50,
      }),
    );
    expect(result).toEqual({ entries: [], total: 75, page: 2, totalPages: 2 });
  });

  it("clamps a page past the last one instead of returning an empty view", async () => {
    count.mockResolvedValue(120);

    const result = await auditHistory(99, 50);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 50 }),
    );
    expect(result).toMatchObject({ page: 3, totalPages: 3, total: 120 });
  });

  it("stays on the first page when the log is empty", async () => {
    count.mockResolvedValue(0);

    const result = await auditHistory(4, 50);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 50 }),
    );
    expect(result).toEqual({ entries: [], total: 0, page: 1, totalPages: 1 });
  });
});
