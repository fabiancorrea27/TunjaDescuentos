// The closed restaurant categories. Location (city, zone, neighbourhood) now
// comes from the curated PostgreSQL catalogue in src/lib/locations.
export const RESTAURANT_CATEGORIES = [
  { value: "hamburguesas", label: "Hamburguesas" },
  { value: "pizza", label: "Pizza" },
  { value: "comida rápida", label: "Comida rápida" },
  { value: "parrilla", label: "Parrilla" },
  { value: "carnes", label: "Carnes" },
  { value: "sushi", label: "Sushi" },
  { value: "mariscos", label: "Mariscos" },
  { value: "italiana", label: "Italiana" },
  { value: "cafetería", label: "Cafetería" },
  { value: "postres", label: "Postres" },
  { value: "panadería", label: "Panadería" },
  { value: "comida saludable", label: "Comida saludable" },
  { value: "restaurante", label: "Restaurante" },
] as const;

export type RestaurantCategory = (typeof RESTAURANT_CATEGORIES)[number]["value"];

export function categoryLabel(value: string): string {
  return (
    RESTAURANT_CATEGORIES.find((option) => option.value === value)?.label ??
    value
  );
}
