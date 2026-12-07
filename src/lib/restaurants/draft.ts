import { z } from "zod";

// Stored lowercase because the ingest looks a restaurant up by the username
// exactly as the scraper sent it: a row saved as "SaborLocal" would never match.
const account = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(/^@/, ""))
  .refine((value) => value === "" || /^[a-z0-9._]{1,30}$/.test(value), {
    message: "La cuenta solo admite letras, números, puntos y guiones bajos.",
  });

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "El identificador es demasiado corto.")
  .max(60, "El identificador es demasiado largo.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Usa minúsculas, números y guiones; sin espacios ni acentos.",
  });

export const restaurantDraft = z.object({
  id: slug,
  name: z
    .string()
    .trim()
    .min(2, "Escribe el nombre del restaurante.")
    .max(80, "El nombre es demasiado largo."),
  account,
  category: z
    .string()
    .trim()
    .min(2, "Escribe la categoría.")
    .max(40, "La categoría es demasiado larga."),
  zone: z
    .string()
    .trim()
    .max(40, "La zona es demasiado larga.")
    .transform((value) => (value === "" ? null : value)),
});

export type RestaurantDraft = z.infer<typeof restaurantDraft>;

// The identifier is the primary key and the public URL, so an edit cannot change
// it. Everything else is the same contract as creation.
export const restaurantEdit = restaurantDraft.omit({ id: true });

export type RestaurantEdit = z.infer<typeof restaurantEdit>;

export type EditRestaurantState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "invalid"; errors: Partial<Record<string, string>> }
  | { status: "error"; message: string };

export type CreateRestaurantState =
  | { status: "idle" }
  | { status: "ok"; name: string }
  | { status: "invalid"; errors: Partial<Record<string, string>> }
  | { status: "error"; message: string };
