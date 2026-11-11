const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const longFormatter = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function toUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDay(value: string): string {
  return dayFormatter.format(toUtcDate(value));
}

export function formatLongDay(value: string): string {
  return longFormatter.format(toUtcDate(value));
}

export function formatLongDate(date: Date): string {
  return longFormatter.format(date);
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
