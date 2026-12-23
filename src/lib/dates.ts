const TIME_ZONE = "America/Bogota";

const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  // Date-only values are parsed at UTC midnight, so formatting them in UTC
  // keeps the calendar day intact.
  timeZone: "UTC",
});

const longFormatter = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const bogotaLongFormatter = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

const bogotaDayFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

function toUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function dateKeyInBogota(date: Date = new Date()): string {
  const parts = bogotaDayFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function formatDay(value: string): string {
  return dayFormatter.format(toUtcDate(value));
}

export function formatLongDay(value: string): string {
  return longFormatter.format(toUtcDate(value));
}

export function formatLongDate(date: Date): string {
  return bogotaLongFormatter.format(date);
}

export function formatDue(days: number): string {
  if (days <= 0) {
    return "Vence hoy";
  }

  if (days === 1) {
    return "Vence mañana";
  }

  return `Vence en ${days} días`;
}
