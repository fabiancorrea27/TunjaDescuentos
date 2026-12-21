"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

const links = [
  { href: "/", label: "Hoy" },
  { href: "/proximas-ofertas", label: "Próximas ofertas" },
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
    // The header's own `flex-wrap` drops the nav to its own line on narrow
    // screens. There the list wraps into two rows instead of scrolling: a
    // sideways scroller clipped the last link, and right-aligning it hid the
    // first ones past the edge. The zero-height item before "Agrega tu
    // restaurante" keeps the split from leaving a single lonely link.
    <nav aria-label="Secciones del sitio" className="min-w-0 max-w-full">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {links.map((link, index) => {
          const isCurrent =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <Fragment key={link.href}>
              {index === 2 ? (
                <li aria-hidden="true" className="text-muted select-none">
                  ·
                </li>
              ) : null}
              {index === 3 ? (
                <>
                  {/* Above 500 px the rows do not split, so the dot is the
                      separator; below it, the row break already is. */}
                  <li
                    aria-hidden="true"
                    className="text-muted hidden select-none min-[500px]:block"
                  >
                    ·
                  </li>
                  <li
                    aria-hidden="true"
                    className="h-0 w-full min-[500px]:hidden"
                  />
                </>
              ) : null}
              <li className="shrink-0">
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
            </Fragment>
          );
        })}
      </ul>
    </nav>
  );
}
