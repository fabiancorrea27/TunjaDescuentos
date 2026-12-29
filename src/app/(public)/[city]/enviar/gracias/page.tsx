import type { Metadata } from "next";
import Link from "next/link";

import { requireCity } from "@/lib/locations/city";
import { cityPath } from "@/lib/site";

export const metadata: Metadata = {
  title: "Recibimos tu oferta",
  robots: { index: false, follow: false },
};

export default async function ThanksPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city: slug } = await params;
  const city = await requireCity(slug);

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12" role="status">
      <h1 className="text-3xl font-semibold tracking-tight">
        Recibimos tu oferta
      </h1>
      <p className="text-muted mt-3 max-w-[60ch] text-sm text-pretty">
        La revisamos antes de publicarla en {city.name}. Si algo no cuadra, te
        escribimos al contacto que dejaste.
      </p>

      <p className="text-muted border-line mt-8 border-t pt-5 text-sm">
        <Link
          className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
          href={cityPath(city.id)}
        >
          Ver las ofertas de hoy
        </Link>
      </p>
    </main>
  );
}
