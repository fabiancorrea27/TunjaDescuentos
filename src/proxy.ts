import { NextResponse, type NextRequest } from "next/server";

import {
  ADMIN_LOGIN_PATH,
  ADMIN_PANEL_PATH,
  adminAccess,
} from "@/lib/auth/admin-access";
import { auth } from "@/lib/auth/config";
import { detailExists } from "@/lib/offers/detail-exists";
import { parseDetailPath } from "@/lib/offers/detail-path";

const notFoundPath = "/not-found";

async function guardAdmin(request: NextRequest): Promise<NextResponse> {
  let hasSession = false;

  try {
    hasSession =
      (await auth.api.getSession({ headers: request.headers })) !== null;
  } catch (error) {
    // A failed check must never open the panel: no session means the login screen.
    console.error("admin session check failed", error);
  }

  const decision = adminAccess(request.nextUrl.pathname, hasSession);

  if (decision === "to-login") {
    return NextResponse.redirect(new URL(ADMIN_LOGIN_PATH, request.url));
  }

  if (decision === "to-panel") {
    return NextResponse.redirect(new URL(ADMIN_PANEL_PATH, request.url));
  }

  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === ADMIN_PANEL_PATH || pathname.startsWith(`${ADMIN_PANEL_PATH}/`)) {
    return guardAdmin(request);
  }

  const lookup = parseDetailPath(pathname);
  if (lookup === null) {
    return NextResponse.next();
  }

  try {
    if (await detailExists(lookup)) {
      return NextResponse.next();
    }
  } catch (error) {
    console.error("detail existence check failed", error);
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL(notFoundPath, request.url));
}

export const config = {
  matcher: ["/oferta/:path*", "/restaurantes/:path*", "/admin/:path*"],
};
