export const ADMIN_LOGIN_PATH = "/admin/login";
export const ADMIN_PANEL_PATH = "/admin";
export const ADMIN_OFFERS_PATH = "/admin/ofertas";
export const ADMIN_HISTORY_PATH = "/admin/historial";
export const ADMIN_RESTAURANTS_PATH = "/admin/restaurantes";
export const ADMIN_LOCATIONS_PATH = "/admin/ubicaciones";

export type AdminAccess = "next" | "to-login" | "to-panel";

// Pure so the redirect matrix can be tested without a session or a database.
export function adminAccess(
  pathname: string,
  hasSession: boolean,
): AdminAccess {
  if (pathname === ADMIN_LOGIN_PATH) {
    return hasSession ? "to-panel" : "next";
  }

  return hasSession ? "next" : "to-login";
}
