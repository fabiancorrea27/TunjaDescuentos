// Rows written before the contact column carry "<conditions> Contacto: <contact>"
// inline. The migration moved the suffix, but the public read path strips it too,
// so a stale deployment or restored backup can never publish a private contact.
const MARKER = " Contacto: ";

export function withoutContactSuffix(conditions: string): string {
  const at = conditions.lastIndexOf(MARKER);

  if (at === -1) {
    return conditions;
  }

  return conditions.slice(0, at).trimEnd();
}
