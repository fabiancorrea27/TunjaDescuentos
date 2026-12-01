export type FieldChange = { field: string; from: string; to: string };

const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const dayAndTime = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

function asText(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }

  // A snapshot timestamp arrives as an ISO string; showing it raw is noise.
  if (typeof value === "string" && timestamp.test(value)) {
    return dayAndTime.format(new Date(value));
  }

  return String(value);
}

// Only the fields that actually differ: a moderation entry changes two of the
// three columns it snapshots, and listing the unchanged one is noise.
export function changedFields(before: unknown, after: unknown): FieldChange[] {
  if (
    typeof before !== "object" ||
    before === null ||
    typeof after !== "object" ||
    after === null
  ) {
    return [];
  }

  const from = before as Record<string, unknown>;
  const to = after as Record<string, unknown>;

  return [...new Set([...Object.keys(from), ...Object.keys(to)])].flatMap(
    (field) => {
      const previous = from[field];
      const next = to[field];

      if (JSON.stringify(previous) === JSON.stringify(next)) {
        return [];
      }

      return [{ field, from: asText(previous), to: asText(next) }];
    },
  );
}
