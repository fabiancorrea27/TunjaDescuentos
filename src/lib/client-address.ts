import { isIP } from "node:net";

// Only trustworthy when the deployment overwrites it, which this code cannot
// verify, so anything that does not parse as an IP collapses to one bucket: any
// other string is an attacker-chosen counter name, and one bucket fails closed.
export const UNKNOWN_CLIENT = "unknown";

// Some proxies append the source port ("1.2.3.4:5678", "[2001:db8::1]:443").
// Without this, every such caller would fail the IP check and share one bucket,
// so a single visitor could block everyone.
const portSuffix = /^(\[[0-9a-fA-F:.]+\]|[^:]+):\d+$/;

function withoutPort(value: string): string {
  const match = portSuffix.exec(value);
  if (match === null) {
    return value;
  }

  // "[2001:db8::1]" -> "2001:db8::1".
  return match[1].replace(/^\[|\]$/g, "");
}

export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = withoutPort(forwarded || headers.get("x-real-ip")?.trim() || "");

  return isIP(candidate) === 0 ? UNKNOWN_CLIENT : candidate;
}
