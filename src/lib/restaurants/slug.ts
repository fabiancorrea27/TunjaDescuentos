const MAX_LENGTH = 60;
const FALLBACK = "restaurante";

// The id is the primary key and the public URL, and the slug schema only admits
// lowercase letters, digits and single hyphens.
export function slugifyRestaurantName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LENGTH)
    .replace(/-+$/g, "");
}

// A visitor cannot pick a slug, so it is derived from the name and checked
// against the directory. A collision gets "-2", "-3"… rather than an error the
// visitor cannot fix.
export async function nextRestaurantSlug(
  name: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const slug = slugifyRestaurantName(name);
  const root = slug.length >= 2 ? slug : FALLBACK;

  let candidate = root;
  let suffix = 2;

  while (await isTaken(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${root.slice(0, MAX_LENGTH - tail.length).replace(/-+$/g, "")}${tail}`;
    suffix += 1;
  }

  return candidate;
}
