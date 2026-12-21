import { z } from "zod";

import { dateKeyInBogota } from "@/lib/dates";
import { offerTypes } from "@/lib/offers/vocabulary";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha.");

export const offerSubmission = z
  .object({
    // A choice from the directory, not a name: the form used to create the
    // restaurant from free text, letting an anonymous request set the public
    // filters. Two rejections because the disabled option arrives as null.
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
    // The checkbox is the authorization itself, so it is validated as a literal:
    // leave it unchecked and the form comes back with this wording, not a generic
    // type error.
    consent: z.literal("on", {
      message: "Debes aceptar la política de privacidad.",
    }),
  })
  .refine(
    (data) => data.validTo >= data.validFrom,
    { message: "La fecha final no puede ser anterior a la inicial.", path: ["validTo"] },
  )
  .refine(
    (data) => data.validTo >= dateKeyInBogota(),
    { message: "La oferta no puede terminar en el pasado.", path: ["validTo"] },
  );

export type OfferSubmission = z.infer<typeof offerSubmission>;

export type SubmissionField = keyof OfferSubmission;

export type SubmissionState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<string, string>>;
      // Echoed back so the form can re-fill itself: React resets a form after
      // its action settles, and an uncontrolled field would come back empty.
      values: Record<string, string>;
      // A select only takes its default on mount, so restoring it needs the
      // field remounted: this is what changes the key.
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
  "consent",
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
