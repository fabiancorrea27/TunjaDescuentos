"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import { cityPath } from "@/lib/urls";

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
  exact,
}: {
  href: string;
  label: string;
  pathname: string;
  exact?: boolean;
}) {
  const isCurrent = exact ? pathname === href : pathname.startsWith(href);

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

export function NavLinks({ cityId }: { cityId: string }) {
  const pathname = usePathname();
  const primaryLinks = [
    { href: cityPath(cityId), label: "Hoy", exact: true },
    {
      href: cityPath(cityId, "/proximas-ofertas"),
      label: "Próximas ofertas",
    },
    { href: cityPath(cityId, "/restaurantes"), label: "Restaurantes" },
  ] as const;
  const secondaryLinks = [
    { href: cityPath(cityId, "/enviar"), label: "Envía tu oferta" },
  ] as const;

  return (
    <nav aria-label="Secciones del sitio" className="min-w-0 max-w-full">
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-0 text-xs sm:gap-x-4 sm:text-sm">
        {primaryLinks.map((link, index) => (
          <Fragment key={link.href}>
            {index === 2 ? (
              <li aria-hidden="true" className="text-muted select-none">
                ·
              </li>
            ) : null}
            <li className="shrink-0">
              <NavItem
                exact={"exact" in link}
                href={link.href}
                label={link.label}
                pathname={pathname}
              />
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
