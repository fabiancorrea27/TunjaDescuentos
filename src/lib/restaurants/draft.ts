import { z } from "zod";

import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";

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

const cityId = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Elige una ciudad de la lista.")
  .max(60, "La ciudad no es válida.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Elige una ciudad de la lista.",
  });

// Closed list instead of free text, so two restaurants in the same place cannot
// end up under different spellings and split the public filter in two.
const category = z
  .string()
  .trim()
  .refine(
    (value) => RESTAURANT_CATEGORIES.some((option) => option.value === value),
    { message: "Elige una categoría de la lista." },
  );

// Optional on input. Membership in the city's curated catalogue is checked by
// the server action/repository, where the catalogue is already loaded.
const place = z
  .string()
  .trim()
  .optional()
  .transform((value) => {
    if (value === undefined || value === "") {
      return null;
    }
    return value.toLowerCase();
  });

export const restaurantFields = z.object({
  id: slug,
  name: z
    .string()
    .trim()
    .min(2, "Escribe el nombre del restaurante.")
    .max(80, "El nombre es demasiado largo."),
  account,
  category,
  cityId,
  zone: place,
  neighbourhood: place,
});

export const restaurantDraft = restaurantFields;
export type RestaurantDraft = z.infer<typeof restaurantDraft>;

// The identifier is the primary key and the public URL, so an edit cannot change
// it. Everything else is the same contract as creation.
export const restaurantEdit = restaurantFields.omit({ id: true });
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

// Approving a proposal edits the same fields an admin would, so it echoes them
// back: a rejected correction must not make the moderator retype everything.
export type ApproveRestaurantState =
  | { status: "idle" }
  | { status: "ok" }
  | {
      status: "invalid";
      errors: Partial<Record<string, string>>;
      values: Record<string, string>;
      attempt: number;
    }
  | {
      status: "error";
      message: string;
      values: Record<string, string>;
      attempt: number;
    };

export const APPROVE_RESTAURANT_FIELDS = [
  "name",
  "id",
  "cityId",
  "category",
  "zone",
  "neighbourhood",
  "account",
] as const;
