// Pure path helper shared by server and client components. Keep it free of
// server-only imports such as env validation.
export function cityPath(cityId: string, path = ""): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return suffix === "/" ? `/${cityId}` : `/${cityId}${suffix}`;
}
