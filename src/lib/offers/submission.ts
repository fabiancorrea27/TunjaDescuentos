import { z } from "zod";

import { offerTypes } from "@/lib/offers/vocabulary";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha.");

export const offerSubmission = z
  .object({
    // A choice from the directory, not a name. The form used to take the
    // restaurant name, category and zone as free text and create the restaurant
    // if it did not exist, so an anonymous request could add rows and change
    // the public category and zone filters. The id has to exist; the action
    // checks that against the catalogue.
    // Two rejections, not one. The type message covers the disabled option,
    // which is not submitted at all so the value arrives as null; `.min(1)`
    // covers a hand-crafted empty string, which the type alone would accept.
    restaurantId: z
      .string({ message: "Elige tu restaurante." })
      .min(1, "Elige tu restaurante."),
    contact: z
      .string()
      .trim()
      .min(5, "Déjanos un email o un teléfono para responderte.")
      .max(120, "El contacto es demasiado largo."),
    title: z
      .string()
      .trim()
      .min(3, "Ponle un título a la oferta.")
      .max(80, "El título es demasiado largo."),
    description: z
      .string()
      .trim()
      .min(10, "Describe la promoción con un poco más de detalle.")
      .max(400, "La descripción es demasiado larga."),
    conditions: z
      .string()
      .trim()
      .min(3, "Escribe las condiciones o di «ninguna».")
      .max(200, "Las condiciones son demasiado largas."),
    type: z.enum(offerTypes, { message: "Elige el tipo de promoción." }),
    value: z
      .string()
      .trim()
      .min(2, "Indica el valor: el descuento, el combo o lo que se regala.")
      .max(80, "El valor es demasiado largo."),
    validFrom: day,
    validTo: day,
  })
  .refine(
    (data) => data.validTo >= data.validFrom,
    { message: "La fecha final no puede ser anterior a la inicial.", path: ["validTo"] },
  )
  .refine(
    (data) => data.validTo >= new Date().toISOString().slice(0, 10),
    { message: "La oferta no puede terminar en el pasado.", path: ["validTo"] },
  );

export type OfferSubmission = z.infer<typeof offerSubmission>;

export type SubmissionField = keyof OfferSubmission;

export type SubmissionState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<string, string>>;
      // Echoed back so the form can re-fill itself. React resets a form after
      // its action settles, and an uncontrolled field would come back empty:
      // the sender had to retype the whole offer to fix one date.
      values: Record<string, string>;
      // Increments per rejection. A select only takes its default on mount, so
      // restoring it needs the field remounted, and this is what changes the key.
      attempt: number;
    }
  | { status: "error"; message: string };

export const SUBMISSION_FIELDS: readonly SubmissionField[] = [
  "restaurantId",
  "contact",
  "title",
  "description",
  "conditions",
  "type",
  "value",
  "validFrom",
  "validTo",
];

export function fieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Partial<Record<string, string>> {
  const errors: Partial<Record<string, string>> = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field !== "string") continue;
    errors[field] ??= issue.message;
  }

  return errors;
}
