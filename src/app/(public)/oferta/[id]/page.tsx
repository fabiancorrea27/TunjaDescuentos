import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { formatDay } from "@/lib/dates";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { buildOfferJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

function statusText(offer: OfferWithRestaurant): string {
  switch (offer.status) {
    case "scheduled":
      return `Empieza el ${formatDay(offer.validFrom)}`;
    case "expired":
      return `Esta oferta venció el ${formatDay(offer.validTo)}`;
    case "expiring":
      return `Por vencer: válida hasta el ${formatDay(offer.validTo)}`;
    case "active":
      return `Vigente hasta el ${formatDay(offer.validTo)}`;
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/oferta/[id]">): Promise<Metadata> {
  const { id } = await params;
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(id, new Date()),
  );

  if (offer === null) {
    return {};
  }

  if (offer === undefined) {
    return { title: "Oferta no encontrada" };
  }

  return {
    title: `${offer.title} · ${offer.restaurant.name}`,
    description: offer.description,
    alternates: { canonical: `/oferta/${offer.id}` },
    openGraph: {
      type: "article",
      title: offer.title,
      description: offer.description,
    },
  };
}

export default async function OfferPage({ params }: PageProps<"/oferta/[id]">) {
  await connection();

  const { id } = await params;
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(id, new Date()),
  );

  if (offer === null) {
    return <ErrorScreen />;
  }

  if (offer === undefined) {
    notFound();
  }

  const upcoming = offer.status === "scheduled" || offer.status === "expired";

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <Link className="text-muted text-sm hover:text-ink" href="/">
        Volver a las ofertas de hoy
      </Link>

      <article className="mt-6">
        <p className="text-muted text-xs tracking-[0.12em] uppercase">
          {offer.restaurant.name}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {offer.title}
        </h1>
        <p className="mt-3">{offer.description}</p>

        <p
          className={`mt-4 text-sm font-medium ${
            upcoming ? "text-muted" : "text-accent"
          }`}
        >
          {statusText(offer)}
        </p>

        <dl className="border-line mt-8 flex flex-col gap-5 border-t pt-6 text-sm">
          <div>
            <dt className="text-muted text-xs tracking-[0.12em] uppercase">
              Condiciones
            </dt>
            <dd className="mt-1">{offer.conditions}</dd>
          </div>
          <div>
            <dt className="text-muted text-xs tracking-[0.12em] uppercase">
              Vigencia
            </dt>
            <dd className="mt-1">
              Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)}
            </dd>
          </div>
          <div>
            <dt className="text-muted text-xs tracking-[0.12em] uppercase">
              Restaurante
            </dt>
            <dd className="mt-1">
              {offer.restaurant.name} · {offer.restaurant.category}
              {offer.restaurant.zone === null
                ? ""
                : ` · ${offer.restaurant.zone}`}
            </dd>
          </div>
        </dl>

        <a
          className="mt-8 inline-block text-sm underline underline-offset-4"
          href={offer.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          Ver la publicación original en Instagram
        </a>
      </article>

      <JsonLd data={buildOfferJsonLd(offer)} />
    </main>
  );
}
