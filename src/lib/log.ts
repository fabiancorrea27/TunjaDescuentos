type Level = "info" | "warn" | "error";

export function logEvent(
  level: Level,
  event: string,
  fields: Record<string, unknown> = {},
): void {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...fields,
  });

  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
}

// A Prisma message quotes the source file, and those quoted lines carry
// whatever values the call site held, user data included. Only the last line is
// the diagnostic; every Prisma error opens with "Invalid `prisma.x` invocation".
const prismaSourceEcho = /^Invalid `prisma\.[\w.]+\(\)` invocation/;

function sanitizeMessage(message: string): string {
  if (!prismaSourceEcho.test(message.trimStart())) {
    return message;
  }

  const lines = message
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

  return lines.at(-1) ?? message;
}

// `message` and `stack` are not enumerable, so JSON of a bare Error is `{}`.
// These three are picked by hand, and the code is what makes a Prisma failure
// findable (P1001 and friends).
export function errorFields(error: unknown): {
  name: string;
  code?: string;
  message: string;
} {
  if (!(error instanceof Error)) {
    return { name: "Unknown", message: String(error) };
  }

  const code = (error as { code?: unknown }).code;
  return {
    name: error.name,
    code: typeof code === "string" ? code : undefined,
    message: sanitizeMessage(error.message),
  };
}
