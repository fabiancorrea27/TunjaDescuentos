import type { Metadata } from "next";

import { RestaurantSubmitForm } from "./submit-form";

export const metadata: Metadata = {
  title: "Agrega tu restaurante",
  description:
    "Propón un restaurante que falta en Ofertas Tunja. Revisamos cada propuesta antes de publicarla.",
  alternates: { canonical: "/agregar-restaurante" },
};

export default function AddRestaurantPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Agrega tu restaurante
      </h1>
      <p className="text-muted mt-2 text-sm">
        Si tu restaurante todavía no está en el directorio, deja sus datos. Lo
        revisamos antes de publicarlo, así que puede tardar un día en aparecer.
      </p>

      <RestaurantSubmitForm />
    </main>
  );
}
