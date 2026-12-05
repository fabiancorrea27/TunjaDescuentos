import { isIP } from "node:net";

// The client address is taken from a forwarded header, which is only trustworthy
// when the deployment overwrites it. That is a hosting fact this code cannot
// verify, so the value is treated as hostile: an address that does not parse as
// an IP never becomes a rate-limit key, because any other string is an
// attacker-chosen counter name. Everything unparseable shares one bucket, which
// fails closed instead of handing out a fresh quota per request.
export const UNKNOWN_CLIENT = "unknown";

export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || headers.get("x-real-ip")?.trim() || "";

  return isIP(candidate) === 0 ? UNKNOWN_CLIENT : candidate;
}
