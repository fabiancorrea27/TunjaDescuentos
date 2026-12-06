import { z } from "zod";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha.");

export const offerEdit = z
  .object({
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
    value: z
      .string()
      .trim()
      .min(2, "Indica el valor: el descuento, el combo o lo que se regala.")
      .max(80, "El valor es demasiado largo."),
    validFrom: day,
    validTo: day,
  })
  .refine((data) => data.validTo >= data.validFrom, {
    message: "La fecha final no puede ser anterior a la inicial.",
    path: ["validTo"],
  });

export type OfferEdit = z.infer<typeof offerEdit>;

export type OfferEditField = keyof OfferEdit;

export type EditState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "invalid"; errors: Partial<Record<string, string>> }
  | { status: "error"; message: string };
