"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Hoy" },
  { href: "/semana", label: "Semana" },
  { href: "/restaurantes", label: "Restaurantes" },
  { href: "/enviar", label: "Envía tu oferta" },
] as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del sitio">
      <ul className="flex items-center gap-4 text-sm">
        {links.map((link) => {
          const isCurrent =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <li key={link.href}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={
                  isCurrent
                    ? "inline-flex min-h-11 items-center text-ink font-medium underline underline-offset-4"
                    : "inline-flex min-h-11 items-center text-muted hover:text-ink active:text-ink"
                }
                href={link.href}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
