import { z } from "zod";

export type CityRef = {
  id: string;
  name: string;
  department: string;
};

export type ZoneOption = {
  value: string;
  label: string;
};

export type NeighbourhoodOption = {
  value: string;
  label: string;
  zone: string;
};

export type CityCatalog = {
  city: CityRef;
  zones: ZoneOption[];
  neighbourhoods: NeighbourhoodOption[];
};

export type LocationCatalogOptions = {
  cities: Array<{
    id: string;
    name: string;
    department: string;
    archived: boolean;
    zones: Array<{
      value: string;
      label: string;
      archived: boolean;
    }>;
    neighbourhoods: Array<{
      value: string;
      label: string;
      zone: string;
      archived: boolean;
    }>;
  }>;
};

export type LocationFormState = {
  status: "idle" | "ok" | "invalid" | "error";
  errors?: Partial<Record<string, string>>;
  message?: string;
};

const locationIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Usa minúsculas, números y guiones; sin espacios ni acentos.",
  });

const locationLabelSchema = z
  .string()
  .trim()
  .min(2, "Escribe el nombre.")
  .max(80, "El nombre es demasiado largo.");

export const cityCreateSchema = z.object({
  id: locationIdSchema,
  name: locationLabelSchema,
  department: locationLabelSchema,
});

export const cityEditSchema = z.object({
  id: locationIdSchema,
  name: locationLabelSchema,
  department: locationLabelSchema,
});

export const zoneCreateSchema = z.object({
  cityId: locationIdSchema,
  slug: locationIdSchema,
  label: locationLabelSchema,
});

export const zoneEditSchema = z.object({
  id: z.string().min(1),
  label: locationLabelSchema,
});

export const neighbourhoodCreateSchema = z.object({
  cityId: locationIdSchema,
  zone: locationIdSchema,
  slug: locationIdSchema,
  label: locationLabelSchema,
});

export const neighbourhoodEditSchema = z.object({
  id: z.string().min(1),
  zone: locationIdSchema,
  label: locationLabelSchema,
});

const locationZoneSeedSchema = z.object({
  id: z.string().min(1),
  cityId: z.string().min(1),
  slug: z.string().min(1),
  label: z.string().min(1),
  position: z.number().int(),
});

const locationNeighbourhoodSeedSchema = z.object({
  id: z.string().min(1),
  cityId: z.string().min(1),
  zone: z.string().min(1),
  slug: z.string().min(1),
  label: z.string().min(1),
  position: z.number().int(),
});

const locationCitySeedSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  position: z.number().int(),
  zones: z.array(locationZoneSeedSchema),
  neighbourhoods: z.array(locationNeighbourhoodSeedSchema),
});

export const locationsSeedSchema = z.object({
  cities: z.array(locationCitySeedSchema),
});

export type LocationsSeed = z.infer<typeof locationsSeedSchema>;
