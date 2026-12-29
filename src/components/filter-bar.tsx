"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type {
  FilterOption,
  FilterOptions,
  OfferFilters,
} from "@/lib/offers/validation";

type FilterBarProps = {
  basePath: string;
  filters: OfferFilters;
  options: FilterOptions;
};

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function FilterBar({ basePath, filters, options }: FilterBarProps) {
  if (options.categories.length === 0 && options.zones.length === 0) {
    return null;
  }

  const categories: FilterOption[] = options.categories.map((value) => ({
    value,
    label: capitalize(value),
  }));

  return (
    <div className="border-line mt-4 flex min-w-0 flex-col gap-4 border-b pb-4 text-sm lg:mt-0 lg:gap-5 lg:border-b-0 lg:pb-0">
      {categories.length > 0 ? (
        <FilterGroup
          basePath={basePath}
          filters={filters}
          label="Categoría"
          param="categoria"
          selected={filters.category}
          values={options.categories.map((value) => ({ value, label: capitalize(value) }))}
        />
      ) : null}
      {options.zones.length > 0 ? (
        <FilterGroup
          basePath={basePath}
          filters={filters}
          label="Zona"
          param="zona"
          selected={filters.zone}
          values={options.zones}
        />
      ) : null}
    </div>
  );
}

type FilterGroupProps = {
  basePath: string;
  filters: OfferFilters;
  label: string;
  param: "categoria" | "zona";
  selected: string | undefined;
  values: FilterOption[];
};

function FilterGroup({
  basePath,
  filters,
  label,
  param,
  selected,
  values,
}: FilterGroupProps) {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const scroller = scrollerRef.current;
    const first = scroller?.firstElementChild;
    const last = scroller?.lastElementChild;
    if (
      !scroller ||
      !(first instanceof HTMLElement) ||
      !(last instanceof HTMLElement)
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setEdges((current) => {
          const next = { ...current };
          for (const entry of entries) {
            const more = entry.intersectionRatio < 1;
            if (entry.target === first) next.start = more;
            if (entry.target === last) next.end = more;
          }
          return next.start === current.start && next.end === current.end
            ? current
            : next;
        });
      },
      { root: scroller, threshold: 1, rootMargin: "1px" },
    );

    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, [values]);

  useEffect(() => {
    scrollerRef.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);

  function nudge(direction: -1 | 1) {
    const scroller = scrollerRef.current;
    if (scroller === null) {
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    scroller.scrollBy({
      left: direction * Math.max(160, scroller.clientWidth * 0.8),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  const plural = `${label.toLowerCase()}s`;
  const scrollerClass = [
    "filter-scroll",
    edges.start ? "more-start" : "",
    edges.end ? "more-end" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <nav
      aria-label={`Filtrar por ${label.toLowerCase()}`}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-ink text-xs font-semibold tracking-[0.12em] uppercase">
          {label}
        </p>
        {edges.start || edges.end ? (
          <div className="flex items-center gap-1">
            {edges.start ? (
              <ScrollButton
                direction="left"
                label={`Ver ${plural} anteriores`}
                onClick={() => nudge(-1)}
              />
            ) : (
              <span aria-hidden="true" className="size-8" />
            )}
            {edges.end ? (
              <ScrollButton
                direction="right"
                label={`Ver más ${plural}`}
                onClick={() => nudge(1)}
              />
            ) : (
              <span aria-hidden="true" className="size-8" />
            )}
          </div>
        ) : null}
      </div>
      <div className="relative min-w-0">
        <ul ref={scrollerRef} className={scrollerClass}>
          <li className="shrink-0">
            <FilterLink
              active={selected === undefined}
              href={buildHref(basePath, filters, param, undefined)}
            >
              {selected === undefined ? "Todas" : "Ver todas"}
            </FilterLink>
          </li>
          {values.map((option) => (
            <li className="shrink-0" key={option.value}>
              <FilterLink
                active={selected === option.value}
                href={buildHref(basePath, filters, param, option.value)}
              >
                {option.label}
              </FilterLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function ScrollButton({
  direction,
  label,
  onClick,
}: {
  direction: "left" | "right";
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="text-ink border-line hover:border-muted inline-flex size-8 shrink-0 items-center justify-center rounded-full border"
      onClick={onClick}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path d={direction === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
      </svg>
    </button>
  );
}

function FilterLink({
  active,
  children,
  href,
}: {
  active: boolean;
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "inline-flex min-h-11 items-center text-ink font-medium underline underline-offset-4"
          : "inline-flex min-h-11 items-center text-muted hover:text-ink active:text-ink"
      }
      href={href}
    >
      {children}
      <PendingSpinner />
    </Link>
  );
}

// `useLinkStatus` only reports from a descendant of the <Link>, so this has to
// stay a child: called in FilterLink, which renders the Link rather than living
// inside it, `pending` stays false and the spinner never appears.
function PendingSpinner() {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return <progress aria-label="Cargando ofertas" className="loading-spinner ml-1.5" />;
}

export function buildHref(
  basePath: string,
  filters: OfferFilters,
  param: "categoria" | "zona",
  value: string | undefined,
): string {
  const next = { ...filters };
  if (param === "categoria") {
    next.category = value;
  } else {
    next.zone = value;
  }

  const params = new URLSearchParams();
  if (next.category !== undefined) params.set("categoria", next.category);
  if (next.zone !== undefined) params.set("zona", next.zone);

  const query = params.toString();
  return query.length === 0 ? basePath : `${basePath}?${query}`;
}
