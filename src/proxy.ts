import * as Sentry from "@sentry/nextjs";
import { NextResponse, type NextRequest } from "next/server";

import {
  ADMIN_LOGIN_PATH,
  ADMIN_PANEL_PATH,
  adminAccess,
} from "@/lib/auth/admin-access";
import { auth } from "@/lib/auth/config";
import { errorFields, logEvent } from "@/lib/log";
import { getPublicCityBySlug } from "@/lib/locations/repository";
import { detailExists } from "@/lib/offers/detail-exists";
import { parseDetailPath } from "@/lib/offers/detail-path";

const notFoundPath = "/not-found";
const globalPaths = new Set([
  "privacidad",
  "terminos",
  "not-found",
  "robots.txt",
  "sitemap.xml",
  "icon.svg",
]);

async function guardAdmin(request: NextRequest): Promise<NextResponse> {
  let hasSession = false;

  try {
    hasSession =
      (await auth.api.getSession({ headers: request.headers })) !== null;
  } catch (error) {
    // A failed check must never open the panel: no session means the login screen.
    Sentry.captureException(error);
    logEvent("error", "admin_session_check.failed", {
      error: errorFields(error),
    });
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

  const [firstSegment] = pathname.split("/").filter(Boolean);
  if (firstSegment !== undefined) {
    const citySlug = decodeURIComponent(firstSegment);
    if (
      !globalPaths.has(citySlug) &&
      !citySlug.startsWith("opengraph-image") &&
      !citySlug.startsWith("_next")
    ) {
      try {
        if ((await getPublicCityBySlug(citySlug)) === null) {
          return NextResponse.rewrite(new URL(notFoundPath, request.url));
        }
      } catch (error) {
        Sentry.captureException(error);
        logEvent("error", "city_existence_check.failed", {
          path: pathname,
          error: errorFields(error),
        });
        return NextResponse.next();
      }
    }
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
    Sentry.captureException(error);
    logEvent("error", "detail_existence_check.failed", {
      path: pathname,
      error: errorFields(error),
    });
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL(notFoundPath, request.url));
}

export const config = {
  matcher: [
    "/:city",
    "/:city/proximas-ofertas",
    "/:city/oferta/:path*",
    "/:city/restaurantes/:path*",
    "/:city/enviar/:path*",
    "/:city/agregar-restaurante/:path*",
    "/admin/:path*",
  ],
};
