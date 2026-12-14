import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Qué datos recibe Ofertas Tunja, para qué se usan, cuánto se conservan y cómo ejercer tus derechos como titular.",
  alternates: { canonical: "/privacidad" },
};

const github = "https://github.com/fabiancorrea27";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Política de privacidad
      </h1>
      <p className="text-muted mt-2 text-sm">
        Última actualización: 13 de diciembre de 2026.
      </p>

      <div className="mt-8 flex flex-col gap-8 text-sm text-ink">
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Quién es el responsable</h2>
          <p className="text-muted text-pretty">
            Ofertas Tunja es un directorio informativo operado por Fabián Correa.
            El canal para cualquier asunto relacionado con tus datos es mi{" "}
            <a
              className="text-ink underline underline-offset-4"
              href={github}
              rel="me noopener noreferrer"
              target="_blank"
            >
              perfil de GitHub
            </a>
            . El sitio no vende productos ni procesa pagos.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Qué datos recogemos</h2>
          <ul className="text-muted flex list-disc flex-col gap-1 pl-5 text-pretty">
            <li>
              <span className="text-ink">Formulario de oferta:</span> el
              restaurante que eliges, un email o teléfono de contacto, el título,
              la descripción, las condiciones, el tipo, el valor y las fechas de
              vigencia.
            </li>
            <li>
              <span className="text-ink">Formulario de restaurante:</span> el
              nombre, la categoría, el barrio y la cuenta de Instagram.
            </li>
            <li>
              <span className="text-ink">Dirección IP:</span> se usa solo para
              limitar los envíos a tres por hora y se elimina en un plazo de dos
              horas aproximadamente.
            </li>
            <li>
              <span className="text-ink">Errores técnicos:</span> Sentry recibe
              la traza del error cuando algo falla. No hay trazas de rendimiento
              ni grabación de sesiones.
            </li>
          </ul>
          <p className="text-muted text-pretty">
            No pedimos datos sensibles, documentos ni información financiera.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">
            Para qué y con qué autorización
          </h2>
          <p className="text-muted text-pretty">
            Al marcar la casilla del formulario das tu autorización previa,
            expresa e informada para tratar esos datos con tres fines: revisar y
            publicar el envío, responderte si algo no cuadra y evitar el abuso
            del formulario. La base es la Ley 1581 de 2012 y el Decreto 1377 de
            2013.
          </p>
          <p className="text-muted text-pretty">
            El contacto <span className="text-ink">nunca se publica</span>; solo
            lo ve quien modera. El nombre del restaurante, la oferta y su
            vigencia sí se publican una vez aprobadas, y quedan asociadas a la
            fecha de publicación.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Qué no hacemos</h2>
          <p className="text-muted text-pretty">
            No vendemos ni compartimos tus datos con terceros para publicidad, no
            creamos perfiles de comportamiento y no usamos herramientas de
            analítica. Tampoco enviamos correos comerciales: solo te escribimos
            si necesitamos aclarar un envío.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Cuánto tiempo se conservan</h2>
          <ul className="text-muted flex list-disc flex-col gap-1 pl-5 text-pretty">
            <li>
              El contacto se conserva mientras la oferta esté publicada y sea
              necesario para responderte; puedes pedir su supresión antes.
            </li>
            <li>La IP del límite de envíos se elimina en unas dos horas.</li>
            <li>
              Los registros de auditoría del panel (quién aprobó o rechazó un
              envío) se conservan para mantener la trazabilidad del contenido
              publicado.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">
            Quiénes intervienen como proveedores
          </h2>
          <p className="text-muted text-pretty">
            Para funcionar, el sitio se apoya en Vercel (alojamiento), Neon
            (base de datos), Sentry (registro de errores) e Instagram, de Meta
            (origen público de las ofertas). Estos proveedores pueden tratar
            datos fuera de Colombia bajo sus propias condiciones. No les
            enviamos el contacto salvo lo estrictamente necesario para operar el
            servicio.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Tus derechos</h2>
          <p className="text-muted text-pretty">
            Puedes conocer, actualizar, rectificar y suprimir tus datos, y
            revocar la autorización en cualquier momento, escribiéndome desde el{" "}
            <a
              className="text-ink underline underline-offset-4"
              href={github}
              rel="me noopener noreferrer"
              target="_blank"
            >
              perfil de GitHub
            </a>
            . Responderé dentro de los plazos legales. Si el sitio no atiende tu
            solicitud, puedes acudir a la Superintendencia de Industria y
            Comercio.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Seguridad</h2>
          <p className="text-muted text-pretty">
            El sitio se sirve por HTTPS, aplica cabeceras de seguridad y
            restringe el panel de moderación a una única cuenta administradora.
            La cookie de sesión del panel es técnica y no se usa para
            seguimiento.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Menores de edad</h2>
          <p className="text-muted text-pretty">
            El sitio no está dirigido a menores de 18 años y no recoge datos de
            menores de forma consciente.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Cambios</h2>
          <p className="text-muted text-pretty">
            Si esta política cambia, la fecha de actualización de arriba también
            cambia. El uso de los formularios se rige por la versión vigente en
            el momento del envío. Consulta también los{" "}
            <Link
              className="text-ink underline underline-offset-4"
              href="/terminos"
            >
              términos y condiciones
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
