import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description:
    "Reglas de uso de MordisCO: contenido de terceros, moderación, envíos y responsabilidad.",
  alternates: { canonical: "/terminos" },
};

const github = "https://github.com/fabiancorrea27";

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Términos y condiciones
      </h1>
      <p className="text-muted mt-2 text-sm">
        Última actualización: 13 de diciembre de 2026.
      </p>

      <div className="mt-8 flex flex-col gap-8 text-sm text-ink">
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Qué es este sitio</h2>
          <p className="text-muted text-pretty">
            MordisCO es un directorio informativo y gratuito que reúne las
            promociones que restaurantes de distintas ciudades de Colombia publican en Instagram. No
            vende productos, no procesa pagos y no intermedia entre el visitante
            y el restaurante.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">
            El contenido es de los restaurantes
          </h2>
          <p className="text-muted text-pretty">
            Cada oferta pertenece al restaurante que la publica y enlaza a su
            publicación original. La información se reproduce con fines
            informativos y de atribución; los derechos sobre textos, imágenes y
            marcas siguen siendo de sus titulares.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">
            No garantizamos vigencia ni condiciones
          </h2>
          <p className="text-muted text-pretty">
            Las promociones cambian sin aviso. Aunque el sitio retira las ofertas
            vencidas, no puede garantizar que una promoción siga disponible, que
            el precio sea el publicado ni que se cumplan las condiciones.
            Confirma todo en el local antes de ir.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Moderación</h2>
          <p className="text-muted text-pretty">
            Revisamos cada envío antes de publicarlo y podemos rechazarlo,
            corregirlo o retirarlo sin aviso previo. Publicar no obliga al sitio
            a mantener la oferta ni a publicar futuros envíos.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Envíos de terceros</h2>
          <p className="text-muted text-pretty">
            Al enviar una oferta o un restaurante declaras que la información es
            veraz, que tienes autorización para publicarla y que no incluye
            contenido ilícito, engañoso ni de terceros sin permiso. Nos concedes
            una autorización no exclusiva para publicarla, moderarla y retirarla.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Sin ventas ni reembolsos</h2>
          <p className="text-muted text-pretty">
            El sitio no cobra ni recibe pagos, por lo que no existe una política
            de reembolsos: cualquier compra o reserva se acuerda directamente con
            el restaurante y se rige por sus propias condiciones.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">
            Propiedad intelectual y enlaces
          </h2>
          <p className="text-muted text-pretty">
            El nombre, el diseño y el código del sitio son de su autor. Los
            enlaces a Instagram y a otros sitios llevan a páginas que no
            controlamos y cuyos términos son responsabilidad de sus titulares.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Responsabilidad</h2>
          <p className="text-muted text-pretty">
            El restaurante es el anunciante y el responsable de su promoción.
            MordisCO no sustituye la información del restaurante ni
            garantiza el cumplimiento de una oferta. En la medida permitida por
            la Ley 1480 de 2011, el sitio no responde por decisiones tomadas a
            partir del contenido publicado. Si detectas una promoción falsa o
            vencida, repórtala desde el{" "}
            <a
              className="text-ink underline underline-offset-4"
              href={github}
              rel="me noopener noreferrer"
              target="_blank"
            >
              perfil de GitHub
            </a>{" "}
            para retirarla.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Ley aplicable y cambios</h2>
          <p className="text-muted text-pretty">
            Estos términos se rigen por la ley colombiana. Si cambian, la fecha
            de actualización de arriba también cambia. Consulta también la{" "}
            <Link
              className="text-ink underline underline-offset-4"
              href="/privacidad"
            >
              política de privacidad
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
