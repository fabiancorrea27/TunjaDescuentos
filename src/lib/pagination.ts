import { z } from "zod";

export const OFFERS_PER_PAGE = 12;
export const ADMIN_PER_PAGE = 10;
export const HISTORY_PER_PAGE = 50;

export type Page<T> = {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
};

export type PageWindow = {
  page: number;
  totalPages: number;
  offset: number;
  limit: number;
};

const pageSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/)
  .transform(Number);

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parsePage(value: string | string[] | undefined): number {
  const parsed = pageSchema.safeParse(firstValue(value));
  return parsed.success ? parsed.data : 1;
}

export function pageWindow(
  requestedPage: number,
  totalItems: number,
  pageSize: number,
): PageWindow {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  const page = Math.min(Math.max(1, safePage), totalPages);

  return {
    page,
    totalPages,
    offset: (page - 1) * pageSize,
    limit: pageSize,
  };
}

export function paginate<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
): Page<T> {
  const window = pageWindow(requestedPage, items.length, pageSize);

  return {
    items: items.slice(window.offset, window.offset + window.limit),
    page: window.page,
    totalPages: window.totalPages,
    total: items.length,
  };
}

export type PageNumber = number | "ellipsis";

// Up to seven pages fit without compression; beyond that, keep the first, last
// and the pages around the current one.
export function pageNumbers(page: number, totalPages: number): PageNumber[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const visible = new Set(
    [1, totalPages, page - 1, page, page + 1].filter(
      (value) => value >= 1 && value <= totalPages,
    ),
  );
  const sorted = [...visible].sort((a, b) => a - b);
  const result: PageNumber[] = [];

  sorted.forEach((value, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && value - previous > 1) {
      result.push("ellipsis");
    }
    result.push(value);
  });

  return result;
}

export function pageHref(
  basePath: string,
  params: Record<string, string | undefined>,
  pageParam: string,
  page: number,
): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (key === pageParam || value === undefined || value === "") {
      continue;
    }
    search.set(key, value);
  }

  if (page > 1) {
    search.set(pageParam, String(page));
  }

  const query = search.toString();
  return query === "" ? basePath : `${basePath}?${query}`;
}
