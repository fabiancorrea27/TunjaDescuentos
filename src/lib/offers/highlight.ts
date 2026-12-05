import type { OfferType } from "./vocabulary";

// `value` is free text whose shape depends on the type ("20%", "Combo a
// 18.000"), so it becomes one headline plus an optional detail.

export type OfferHighlight = {
  // Never empty.
  headline: string;
  // The original `value` only when it adds what the headline cannot, such as
  // which combo is free; null when it would just repeat it.
  detail: string | null;
};

const typeLabel: Record<OfferType, string> = {
  discount: "Descuento",
  two_for_one: "2x1",
  combo: "Combo",
  freebie: "Gratis",
};

// Case, accent and whitespace folding, so "2X1", "2 x 1" and " 2x1 " compare
// equal.
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function percentFrom(value: string): string | null {
  // The first number attached to a percent sign is the discount; a Colombian
  // comma decimal is normalised rather than parsed.
  const match = /(\d+(?:[.,]\d+)?)\s*%|%\s*(\d+(?:[.,]\d+)?)/.exec(value);
  const digits = (match?.[1] ?? match?.[2] ?? "").replace(",", ".");
  return digits.length > 0 && Number(digits) > 0 ? `${digits}%` : null;
}

function isTwoForOne(value: string): boolean {
  return /\b2\s*(?:x|por)\s*1\b/i.test(value);
}

// "Algo gratis" leaves nothing to add, unlike "Bebida gratis", so the
// information-free words are stripped and an empty result means bare.
function isBareFreebie(value: string): boolean {
  const stripped = fold(value)
    .replace(/\b(algo|producto|articulo|item|cosa|detalle|obsequio)\b/g, "")
    .replace(/\b(gratis|gratuito|gratuita|gratuitos|gratuitas|sin|costo|de|regalo|totalmente|completamente|absolutamente)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
  return stripped.length === 0;
}

// A price needs a currency sign, a thousands separator or mil/pesos: a bare
// small number is people ("para 10"), not pesos.
function priceFrom(value: string): string | null {
  const match =
    /\$\s*(\d[\d.,]*)|(\d{1,3}(?:[.,]\d{3})+)|(\d+)\s*(?:mil\b|pesos?\b)/i.exec(value);
  const amount = (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").replace(/[.,]$/, "");
  return amount.length === 0 ? null : `desde $${amount}`;
}

// Strips the leading "Combo" so the detail does not repeat the headline.
function withoutComboWord(value: string): string {
  return value
    .replace(/^\s*(?:combo|combos|promo|promocion|promoción)\b\s*(?:de|del|a|por)?\s*/i, "")
    .trim();
}

export function offerHighlight(type: OfferType, value: string): OfferHighlight {
  const raw = value.trim();
  const label = typeLabel[type];

  // Kept only when it differs from the headline, compared by equality: "Bebida
  // gratis" contains "gratis" and is still the useful part.
  const detail = (text: string | null, headline: string) => {
    if (text === null || text.length === 0) {
      return null;
    }
    return fold(text) === fold(headline) ? null : text;
  };

  switch (type) {
    case "discount": {
      const headline = percentFrom(raw) ?? label;
      return { headline, detail: detail(raw, headline) };
    }
    case "two_for_one":
      // Containment is the right test here only because the headline is a
      // symbol.
      return {
        headline: label,
        detail: isTwoForOne(raw) ? null : detail(raw, label),
      };
    case "combo": {
      // The price is the most useful thing a combo says, so it leads the detail.
      const price = priceFrom(raw);
      return {
        headline: label,
        detail: price ?? detail(withoutComboWord(raw), label),
      };
    }
    case "freebie":
      // "Algo gratis" repeats the headline; "Bebida gratis" names what is free.
      return {
        headline: label,
        detail: isBareFreebie(raw) ? null : detail(raw, label),
      };
  }
}

// For surfaces with no room for the value, such as a compact list row.
export function offerTypeLabel(type: OfferType): string {
  return typeLabel[type];
}
