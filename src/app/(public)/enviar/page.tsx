import type { Metadata } from "next";

import { SubmitForm } from "./submit-form";

export const metadata: Metadata = {
  title: "Envía tu oferta",
  description:
    "Publica gratis la promoción de tu restaurante en Ofertas Tunja. Revisamos cada oferta antes de publicarla.",
  alternates: { canonical: "/enviar" },
};

export default function SubmitPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Envía tu oferta</h1>
      <p className="text-muted mt-2 text-sm">
        Es gratis. Revisamos cada promoción antes de publicarla, así que puede
        tardar un día en aparecer.
      </p>

      <SubmitForm />
    </main>
  );
}
