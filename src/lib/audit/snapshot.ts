// Prisma wants a plain JSON value: a Date inside it would not serialise, which
// the round trip pins.
export function snapshot(value: object) {
  return JSON.parse(JSON.stringify(value));
}
