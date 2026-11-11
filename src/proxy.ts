import { NextResponse, type NextRequest } from "next/server";

import { detailExists } from "@/lib/offers/detail-exists";
import { parseDetailPath } from "@/lib/offers/detail-path";

const notFoundPath = "/not-found";

export async function proxy(request: NextRequest) {
  const lookup = parseDetailPath(request.nextUrl.pathname);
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
  matcher: ["/oferta/:path*", "/restaurantes/:path*"],
};
