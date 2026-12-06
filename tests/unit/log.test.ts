import { describe, expect, it, vi } from "vitest";

import { errorFields, logEvent } from "@/lib/log";

describe("logEvent", () => {
  it("writes one line of JSON with the level, the event and the fields", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});

    logEvent("info", "ingest.stored", { accepted: 2, rejected: 1 });

    const line = JSON.parse(spy.mock.calls[0][0] as string);
    expect(line).toMatchObject({
      level: "info",
      event: "ingest.stored",
      accepted: 2,
      rejected: 1,
    });
    expect(typeof line.time).toBe("string");

    spy.mockRestore();
  });

  it("sends errors to the error stream, not the log stream", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    logEvent("error", "ingest.failed", { error: "boom" });

    expect(log).not.toHaveBeenCalled();
    expect(JSON.parse(error.mock.calls[0][0] as string)).toMatchObject({
      level: "error",
      event: "ingest.failed",
      error: "boom",
    });

    log.mockRestore();
    error.mockRestore();
  });
});

describe("errorFields", () => {
  it("keeps the name, the code and the message", () => {
    const error = Object.assign(new Error("no se pudo conectar"), {
      name: "PrismaClientKnownRequestError",
      code: "P1001",
    });

    expect(errorFields(error)).toEqual({
      name: "PrismaClientKnownRequestError",
      code: "P1001",
      message: "no se pudo conectar",
    });
  });

  it("has no code for a plain error, instead of writing undefined", () => {
    expect(errorFields(new Error("boom"))).toEqual({
      name: "Error",
      code: undefined,
      message: "boom",
    });
  });

  it("survives a thrown value that is not an Error", () => {
    expect(errorFields("solo un texto")).toEqual({
      name: "Unknown",
      message: "solo un texto",
    });
  });

  it("is what stringify cannot do on its own", () => {
    // The reason this helper exists: JSON.stringify(new Error(x)) is "{}".
    expect(JSON.stringify({ error: new Error("boom") })).toBe('{"error":{}}');
  });

  it("drops the source echo Prisma puts in front of the real cause", () => {
    // Shape copied from a real P2002: the quoted lines carry call-site values,
    // one of them the email of a user.
    const message = [
      "",
      "Invalid `prisma.user.create()` invocation in",
      "C:\\app\\src\\actions.ts:30:17",
      "",
      '  27 const fila = { email: "correo-de-usuario@ejemplo.com" };',
      "  28 await prisma.user.create({ data: fila });",
      "→ 30   prisma.user.create(",
      "Unique constraint failed on the constraint: `user_email_key`",
    ].join("\n");

    const fields = errorFields(
      Object.assign(new Error(message), { code: "P2002" }),
    );

    expect(fields.message).toBe(
      "Unique constraint failed on the constraint: `user_email_key`",
    );
    expect(fields.message).not.toContain("correo-de-usuario@ejemplo.com");
    expect(fields.message).not.toContain("actions.ts");
    expect(fields.code).toBe("P2002");
  });

  it("keeps a message that is already the cause", () => {
    expect(errorFields(new Error("Can't reach database server")).message).toBe(
      "Can't reach database server",
    );
  });
});
