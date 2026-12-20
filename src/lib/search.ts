function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function matchesSearch(
  query: string | undefined,
  ...fields: Array<string | null | undefined>
): boolean {
  const words = normalize(query ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return true;
  }

  const haystack = normalize(
    fields.filter((value): value is string => Boolean(value)).join(" "),
  );

  return words.every((word) => haystack.includes(word));
}
