"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Hoy" },
  { href: "/semana", label: "Semana" },
  { href: "/restaurantes", label: "Restaurantes" },
  { href: "/agregar-restaurante", label: "Agrega tu restaurante" },
  { href: "/enviar", label: "Envía tu oferta" },
] as const;

// `useLinkStatus` only reports from a descendant of the <Link>, which is why
// this is a child component rather than the Link itself.
function NavPending() {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return <progress aria-label="Cargando" className="loading-spinner ml-1.5" />;
}

export function NavLinks() {
  const pathname = usePathname();

  return (
    // Below ~46rem the row cannot hold the brand and four links on one line, so
    // the list scrolls sideways inside its own track instead of wrapping into
    // three rows that push the content down the page.
    <nav aria-label="Secciones del sitio" className="min-w-0 max-w-full">
      <ul className="flex items-center justify-end gap-x-4 overflow-x-auto text-sm [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {links.map((link) => {
          const isCurrent =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <li key={link.href} className="shrink-0">
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={
                  isCurrent
                    ? "text-ink inline-flex min-h-11 items-center font-medium whitespace-nowrap underline underline-offset-4"
                    : "text-muted hover:text-ink active:text-ink inline-flex min-h-11 items-center whitespace-nowrap"
                }
                href={link.href}
              >
                {link.label}
                <NavPending />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
