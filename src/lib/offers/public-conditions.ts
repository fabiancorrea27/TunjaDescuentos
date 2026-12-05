// Offers submitted before the contact column existed carry the submitter's
// phone or email appended to the published conditions text as
// "<conditions> Contacto: <contact>". The migration moved the suffix into its
// own column, but the public read path strips it as well: a row written by a
// stale deployment, a restored backup or a future writer that forgets is still
// never published with a private contact in it.
const MARKER = " Contacto: ";

export function withoutContactSuffix(conditions: string): string {
  const at = conditions.lastIndexOf(MARKER);

  if (at === -1) {
    return conditions;
  }

  return conditions.slice(0, at).trimEnd();
}
