import { isIP } from "node:net";

// The client address is taken from a forwarded header, which is only trustworthy
// when the deployment overwrites it. That is a hosting fact this code cannot
// verify, so the value is treated as hostile: an address that does not parse as
// an IP never becomes a rate-limit key, because any other string is an
// attacker-chosen counter name. Everything unparseable shares one bucket, which
// fails closed instead of handing out a fresh quota per request.
export const UNKNOWN_CLIENT = "unknown";

// Some proxies append the source port ("1.2.3.4:5678", "[2001:db8::1]:443").
// Without this, every such caller would fail the IP check, fall into the shared
// bucket, and be rate-limited together: one visitor could then block everyone.
const portSuffix = /^(\[[0-9a-fA-F:.]+\]|[^:]+):\d+$/;

function withoutPort(value: string): string {
  const match = portSuffix.exec(value);
  if (match === null) {
    return value;
  }

  // "[2001:db8::1]" -> "2001:db8::1"; "1.2.3.4" -> unchanged.
  return match[1].replace(/^\[|\]$/g, "");
}

export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = withoutPort(forwarded || headers.get("x-real-ip")?.trim() || "");

  return isIP(candidate) === 0 ? UNKNOWN_CLIENT : candidate;
}
