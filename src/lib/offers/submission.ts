import { z } from "zod";

import { offerTypes } from "@/lib/offers/vocabulary";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha.");

export const offerSubmission = z
  .object({
    restaurantName: z
      .string()
      .trim()
      .min(2, "Escribe el nombre del restaurante.")
      .max(80, "El nombre es demasiado largo."),
    category: z
      .string()
      .trim()
      .min(2, "Cuéntanos qué tipo de comida sirves.")
      .max(40, "La categoría es demasiado larga."),
    zone: z
      .string()
      .trim()
      .min(2, "Dinos en qué zona estás.")
      .max(40, "La zona es demasiado larga."),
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
  | { status: "ok" }
  | { status: "invalid"; errors: Partial<Record<string, string>> }
  | { status: "error"; message: string };

export const SUBMISSION_FIELDS: readonly SubmissionField[] = [
  "restaurantName",
  "category",
  "zone",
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
