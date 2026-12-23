"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

const primaryLinks = [
  { href: "/", label: "Hoy" },
  { href: "/proximas-ofertas", label: "Próximas ofertas" },
  { href: "/restaurantes", label: "Restaurantes" },
] as const;

const secondaryLinks = [{ href: "/enviar", label: "Envía tu oferta" }] as const;

// `useLinkStatus` only reports from a descendant of the <Link>, which is why
// this is a child component rather than the Link itself.
function NavPending() {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return <progress aria-label="Cargando" className="loading-spinner ml-1.5" />;
}

function NavItem({
  href,
  label,
  pathname,
}: {
  href: string;
  label: string;
  pathname: string;
}) {
  const isCurrent =
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      aria-current={isCurrent ? "page" : undefined}
      className={
        isCurrent
          ? "text-ink inline-flex min-h-11 items-center font-medium whitespace-nowrap underline underline-offset-4"
          : "text-muted hover:text-ink active:text-ink inline-flex min-h-11 items-center whitespace-nowrap"
      }
      href={href}
    >
      {label}
      <NavPending />
    </Link>
  );
}

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del sitio" className="min-w-0 max-w-full">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {primaryLinks.map((link, index) => (
          <Fragment key={link.href}>
            {index === 2 ? (
              <li aria-hidden="true" className="text-muted select-none">
                ·
              </li>
            ) : null}
            <li className="shrink-0">
              <NavItem href={link.href} label={link.label} pathname={pathname} />
            </li>
          </Fragment>
        ))}
        <li
          aria-hidden="true"
          className="text-muted hidden select-none md:block"
        >
          ·
        </li>
        {secondaryLinks.map((link) => (
          <li className="hidden shrink-0 md:block" key={link.href}>
            <NavItem href={link.href} label={link.label} pathname={pathname} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
