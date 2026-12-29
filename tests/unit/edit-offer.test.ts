import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueOrThrow = vi.fn();
const update = vi.fn();
const create = vi.fn();

const tx = {
  offer: { findUniqueOrThrow, update },
  auditLog: { create },
};

vi.mock("@/lib/db", () => ({
  prisma: {
    $transaction: (run: (client: unknown) => Promise<unknown>) => run(tx),
  },
}));

const { editOffer, restoreOffer, withdrawOffer } = await import(
  "@/lib/moderation/edit-offer"
);

const actor = { id: "user-1", email: "admin@example.com" };

const current = {
  title: "Bebida gratis",
  description: "Con tu menú",
  conditions: "En el local",
  value: "Una bebida",
  validFrom: new Date("2026-11-01T00:00:00.000Z"),
  validTo: new Date("2026-11-30T00:00:00.000Z"),
  restaurant: { cityId: "tunja" },
};

const edit = {
  title: "Bebida gratis",
  description: "Con tu menú del día",
  conditions: "En el local",
  value: "Una bebida",
  validFrom: "2026-11-01",
  validTo: "2026-12-15",
};

describe("editOffer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockResolvedValue({});
    create.mockResolvedValue({});
    findUniqueOrThrow.mockResolvedValue(current);
  });

  it("writes the new text and the new dates", async () => {
    await editOffer("WOKBebida-0", edit, actor);

    expect(update).toHaveBeenCalledWith({
      where: { id: "WOKBebida-0" },
      data: {
        title: edit.title,
        description: edit.description,
        conditions: edit.conditions,
        value: edit.value,
        validFrom: new Date("2026-11-01T00:00:00.000Z"),
        validTo: new Date("2026-12-15T00:00:00.000Z"),
      },
    });
  });

  it("keeps the previous values in the audit entry", async () => {
    await editOffer("WOKBebida-0", edit, actor);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "edit",
        entity: "offer",
        entityId: "WOKBebida-0",
        cityId: "tunja",
        before: {
          title: "Bebida gratis",
          description: "Con tu menú",
          conditions: "En el local",
          value: "Una bebida",
          validFrom: "2026-11-01T00:00:00.000Z",
          validTo: "2026-11-30T00:00:00.000Z",
        },
        after: expect.objectContaining({
          description: "Con tu menú del día",
          validTo: "2026-12-15T00:00:00.000Z",
        }),
      }),
    });
  });

  it("does not log the edit when the write fails", async () => {
    update.mockRejectedValue(new Error("database down"));

    await expect(editOffer("WOKBebida-0", edit, actor)).rejects.toThrow(
      "database down",
    );

    expect(create).not.toHaveBeenCalled();
  });
});

describe("withdrawOffer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockResolvedValue({});
    create.mockResolvedValue({});
    findUniqueOrThrow.mockResolvedValue({
      moderation: "approved",
      restaurant: { cityId: "tunja" },
    });
  });

  it("moves the offer to withdrawn instead of deleting it", async () => {
    await withdrawOffer("WOKBebida-0", actor);

    expect(update).toHaveBeenCalledWith({
      where: { id: "WOKBebida-0" },
      data: { moderation: "withdrawn" },
    });
  });

  it("records the state it came from", async () => {
    await withdrawOffer("WOKBebida-0", actor);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "withdraw",
        cityId: "tunja",
        before: { moderation: "approved" },
        after: { moderation: "withdrawn" },
      }),
    });
  });

  it("does not log a withdrawal that never happened", async () => {
    update.mockRejectedValue(new Error("database down"));

    await expect(withdrawOffer("WOKBebida-0", actor)).rejects.toThrow(
      "database down",
    );

    expect(create).not.toHaveBeenCalled();
  });
});

describe("restoreOffer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockResolvedValue({});
    create.mockResolvedValue({});
    findUniqueOrThrow.mockResolvedValue({
      moderation: "withdrawn",
      restaurant: { cityId: "tunja" },
    });
  });

  it("puts the offer back in the catalogue", async () => {
    await restoreOffer("WOKBebida-0", actor);

    expect(update).toHaveBeenCalledWith({
      where: { id: "WOKBebida-0" },
      data: { moderation: "approved" },
    });
  });

  it("records the withdrawal it undoes", async () => {
    await restoreOffer("WOKBebida-0", actor);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "restore",
        cityId: "tunja",
        before: { moderation: "withdrawn" },
        after: { moderation: "approved" },
      }),
    });
  });

  it("does not log a restore that never happened", async () => {
    update.mockRejectedValue(new Error("database down"));

    await expect(restoreOffer("WOKBebida-0", actor)).rejects.toThrow(
      "database down",
    );

    expect(create).not.toHaveBeenCalled();
  });
});
