// Prisma wants a plain JSON value, and a Date inside it would not serialise;
// the round trip pins both.
export function snapshot(value: object) {
  return JSON.parse(JSON.stringify(value));
}
