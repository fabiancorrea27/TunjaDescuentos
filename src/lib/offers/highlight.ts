import type { OfferType } from "./vocabulary";

// `value` is free text: the scraper pulls it out of a caption, the form takes it
// from a person. Its shape depends on the type — "20%" for a discount, "Combo a
// 18.000" for a combo — so the card cannot render it as a headline on its own.
// These turn each type into one short headline plus an optional detail, keeping
// whatever nuance the free text adds instead of throwing it away.

export type OfferHighlight = {
  // What the card leads with. Never empty.
  headline: string;
  // The original `value` when it says something the headline cannot, such as
  // which combo or what exactly is free. Null when it would only repeat it.
  detail: string | null;
};

const typeLabel: Record<OfferType, string> = {
  discount: "Descuento",
  two_for_one: "2x1",
  combo: "Combo",
  freebie: "Gratis",
};

// Case and accent folding, whitespace collapsed, so "2X1", "2 x 1" and " 2x1 "
// all compare equal to the headline they would otherwise duplicate.
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function percentFrom(value: string): string | null {
  // Accepts "20%", "20 %", "-20%", "%20" and "descuento del 20%": the first
  // number attached to a percent sign is the discount. Colombian decimals use a
  // comma, so it is normalised rather than parsed.
  const match = /(\d+(?:[.,]\d+)?)\s*%|%\s*(\d+(?:[.,]\d+)?)/.exec(value);
  const digits = (match?.[1] ?? match?.[2] ?? "").replace(",", ".");
  return digits.length > 0 && Number(digits) > 0 ? `${digits}%` : null;
}

function isTwoForOne(value: string): boolean {
  return /\b2\s*(?:x|por)\s*1\b/i.test(value);
}

// A freebie whose value says only that something is free, such as "Algo gratis"
// or "sin costo". It leaves nothing to add, unlike "Bebida gratis", which names
// the item. The words that carry no information on their own are stripped, and
// if nothing is left the value is bare.
function isBareFreebie(value: string): boolean {
  const stripped = fold(value)
    .replace(/\b(algo|producto|articulo|item|cosa|detalle|obsequio)\b/g, "")
    .replace(/\b(gratis|gratuito|gratuita|gratuitos|gratuitas|sin|costo|de|regalo|totalmente|completamente|absolutamente)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
  return stripped.length === 0;
}

// The amount in a combo, such as "18.000" in "Combo a 18.000". Colombian prices
// use a dot for thousands, so the digits are kept as written, not parsed.
// A bare small number is not a price: "Veterana XXL para 10" says ten people,
// not ten pesos. So the number needs a currency sign, a thousands separator, or
// the word mil/pesos after it before it counts.
function priceFrom(value: string): string | null {
  const match =
    /\$\s*(\d[\d.,]*)|(\d{1,3}(?:[.,]\d{3})+)|(\d+)\s*(?:mil\b|pesos?\b)/i.exec(value);
  const amount = (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").replace(/[.,]$/, "");
  return amount.length === 0 ? null : `desde $${amount}`;
}

// What is left of a combo value once the word "Combo" is removed, so a "Combo"
// headline is not followed by a detail that starts with "Combo" again.
function withoutComboWord(value: string): string {
  return value
    .replace(/^\s*(?:combo|combos|promo|promocion|promoción)\b\s*(?:de|del|a|por)?\s*/i, "")
    .trim();
}

export function offerHighlight(type: OfferType, value: string): OfferHighlight {
  const raw = value.trim();
  const label = typeLabel[type];

  // The detail only survives when it says something the headline cannot. A
  // value equal to the headline ("20%" under a "20%" headline) is dropped, so
  // the card never says the same thing twice. It compares by equality, not
  // containment: "Bebida gratis" contains "gratis" and is still the useful part.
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
      // "2 x 1" and "2x1" say exactly what the headline says; anything else is
      // kept. This is the one case where containment is the right test, because
      // the headline is a symbol rather than a word.
      return {
        headline: label,
        detail: isTwoForOne(raw) ? null : detail(raw, label),
      };
    case "combo": {
      // The price is the most useful thing a combo can say, so it leads the
      // detail. Without one, whatever is left after dropping the repeated word
      // "Combo" carries the description.
      const price = priceFrom(raw);
      return {
        headline: label,
        detail: price ?? detail(withoutComboWord(raw), label),
      };
    }
    case "freebie":
      // "Algo gratis" carries nothing the headline does not, but "Bebida
      // gratis" names what is free, so only an exact repeat is dropped.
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
