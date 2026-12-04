import type { Metadata } from "next";
import { connection } from "next/server";

import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";

import { SubmitForm } from "./submit-form";

// The restaurant list is read per request, so the route is never prerendered.
export const instant = false;

export const metadata: Metadata = {
  title: "Envía tu oferta",
  description:
    "Publica gratis la promoción de tu restaurante en Ofertas Tunja. Revisamos cada oferta antes de publicarla.",
  alternates: { canonical: "/enviar" },
};

export default async function SubmitPage() {
  // The date is unstable, so it cannot be prerendered: wait for the request
  // before reading it, the same way the other listing pages do.
  await connection();
  const restaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(new Date()),
  );

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Envía tu oferta</h1>
      <p className="text-muted mt-2 text-sm">
        Es gratis. Revisamos cada promoción antes de publicarla, así que puede
        tardar un día en aparecer.
      </p>

      {restaurants === null ? (
        <p
          className="border-line mt-8 border-t pt-5 text-sm text-muted"
          role="status"
        >
          No pudimos cargar la lista de restaurantes ahora mismo. Inténtalo de
          nuevo en un rato.
        </p>
      ) : (
        <SubmitForm restaurants={restaurants} />
      )}
    </main>
  );
}
