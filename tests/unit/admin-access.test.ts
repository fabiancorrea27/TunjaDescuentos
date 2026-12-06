import { describe, expect, it } from "vitest";

import { ADMIN_LOGIN_PATH, adminAccess } from "@/lib/auth/admin-access";

describe("adminAccess", () => {
  it("sends an anonymous visitor of the panel to the login", () => {
    expect(adminAccess("/admin", false)).toBe("to-login");
  });

  it("lets an anonymous visitor open the login", () => {
    expect(adminAccess(ADMIN_LOGIN_PATH, false)).toBe("next");
  });

  it("lets a session into the panel", () => {
    expect(adminAccess("/admin", true)).toBe("next");
  });

  it("sends a session away from the login", () => {
    expect(adminAccess(ADMIN_LOGIN_PATH, true)).toBe("to-panel");
  });

  it("protects nested admin routes", () => {
    expect(adminAccess("/admin/ofertas", false)).toBe("to-login");
    expect(adminAccess("/admin/ofertas", true)).toBe("next");
  });
});
