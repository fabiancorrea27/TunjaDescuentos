import { describe, expect, it } from "vitest";

import { clientAddress, UNKNOWN_CLIENT } from "@/lib/client-address";

function requestWith(entries: Record<string, string>): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(entries)) {
    headers.set(name, value);
  }
  return headers;
}

// The forwarded headers are only trustworthy when the deployment overwrites
// them. The value is treated as hostile: anything that is not an address is
// rejected, because any other string would be an attacker-chosen rate-limit
// key and would hand out a fresh quota per request.
describe("clientAddress", () => {
  it("takes the first hop of the forwarded header", () => {
    expect(
      clientAddress(
        requestWith({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" }),
      ),
    ).toBe("203.0.113.7");
  });

  it("accepts an IPv6 address", () => {
    expect(clientAddress(requestWith({ "x-forwarded-for": "2001:db8::1" }))).toBe(
      "2001:db8::1",
    );
  });

  // Some proxies append the source port. If that form were rejected, every such
  // caller would share one bucket and one of them could block the rest.
  it("strips an IPv4 source port", () => {
    expect(clientAddress(requestWith({ "x-forwarded-for": "203.0.113.7:5678" }))).toBe(
      "203.0.113.7",
    );
  });

  it("strips a bracketed IPv6 source port", () => {
    expect(
      clientAddress(requestWith({ "x-forwarded-for": "[2001:db8::1]:443" })),
    ).toBe("2001:db8::1");
  });

  it("strips a port on the real-ip header too", () => {
    expect(clientAddress(requestWith({ "x-real-ip": "198.51.100.4:8080" }))).toBe(
      "198.51.100.4",
    );
  });

  it("falls back to the real-ip header", () => {
    expect(clientAddress(requestWith({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4",
    );
  });

  it("prefers the forwarded header over the real-ip header", () => {
    expect(
      clientAddress(
        requestWith({
          "x-forwarded-for": "203.0.113.7",
          "x-real-ip": "198.51.100.4",
        }),
      ),
    ).toBe("203.0.113.7");
  });

  it("shares one bucket when no header is present", () => {
    expect(clientAddress(requestWith({}))).toBe(UNKNOWN_CLIENT);
  });

  it.each([
    ["an arbitrary label", "attacker"],
    ["a chosen prefix", "2001:db8"],
    ["a value with a non-numeric colon tail", "1.2.3.4:abc"],
    ["an empty string", ""],
    ["whitespace", "   "],
    ["a hostname", "evil.example"],
  ])("rejects %s instead of using it as a key", (_label, value) => {
    expect(clientAddress(requestWith({ "x-forwarded-for": value }))).toBe(
      UNKNOWN_CLIENT,
    );
  });

  it("does not use the real-ip header when the forwarded one is invalid", () => {
    // Both headers are attacker-controlled in the case that matters, so falling
    // through to the second one would just move the weakness.
    expect(
      clientAddress(
        requestWith({
          "x-forwarded-for": "not-an-address",
          "x-real-ip": "198.51.100.4",
        }),
      ),
    ).toBe(UNKNOWN_CLIENT);
  });
});
