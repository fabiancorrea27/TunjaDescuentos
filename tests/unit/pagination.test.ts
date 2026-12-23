import { describe, expect, it } from "vitest";

import {
  pageHref,
  pageNumbers,
  pageWindow,
  paginate,
  parsePage,
} from "@/lib/pagination";

describe("parsePage", () => {
  it("reads a positive integer", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(" 12 ")).toBe(12);
  });

  it("falls back to the first page for missing or invalid values", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-2")).toBe(1);
    expect(parsePage("2.5")).toBe(1);
    expect(parsePage("dos")).toBe(1);
  });

  it("takes the first value when the parameter repeats", () => {
    expect(parsePage(["4", "9"])).toBe(4);
  });
});

describe("pageWindow", () => {
  it("clamps the page to the available range", () => {
    expect(pageWindow(0, 25, 10)).toEqual({
      page: 1,
      totalPages: 3,
      offset: 0,
      limit: 10,
    });
    expect(pageWindow(-3, 25, 10)).toMatchObject({ page: 1 });
    expect(pageWindow(9, 25, 10)).toEqual({
      page: 3,
      totalPages: 3,
      offset: 20,
      limit: 10,
    });
  });

  it("keeps one empty page when there is nothing", () => {
    expect(pageWindow(2, 0, 10)).toEqual({
      page: 1,
      totalPages: 1,
      offset: 0,
      limit: 10,
    });
  });

  it("treats a non-finite request as the first page", () => {
    expect(pageWindow(Number.NaN, 25, 10)).toMatchObject({ page: 1, offset: 0 });
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1);

  it("returns the slice for the requested page", () => {
    expect(paginate(items, 2, 10)).toEqual({
      items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      page: 2,
      totalPages: 3,
      total: 25,
    });
  });

  it("returns the remainder on the last page", () => {
    expect(paginate(items, 3, 10).items).toEqual([21, 22, 23, 24, 25]);
  });

  it("clamps a page past the end to the last page", () => {
    expect(paginate(items, 99, 10)).toMatchObject({
      items: [21, 22, 23, 24, 25],
      page: 3,
      totalPages: 3,
    });
  });

  it("handles an empty list without inventing pages", () => {
    expect(paginate([], 3, 10)).toEqual({
      items: [],
      page: 1,
      totalPages: 1,
      total: 0,
    });
  });
});

describe("pageNumbers", () => {
  it("lists every page when there are seven or fewer", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(2, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the ends and the neighbors of the current page", () => {
    expect(pageNumbers(1, 8)).toEqual([1, 2, "ellipsis", 8]);
    expect(pageNumbers(4, 8)).toEqual([1, "ellipsis", 3, 4, 5, "ellipsis", 8]);
    expect(pageNumbers(8, 8)).toEqual([1, "ellipsis", 7, 8]);
  });
});

describe("pageHref", () => {
  it("keeps the filters and adds the requested page", () => {
    expect(
      pageHref("/", { categoria: "parrilla", zona: "Centro" }, "pagina", 2),
    ).toBe("/?categoria=parrilla&zona=Centro&pagina=2");
  });

  it("omits the page parameter on the first page", () => {
    expect(
      pageHref("/proximas-ofertas", { categoria: "parrilla", zona: undefined }, "pagina", 1),
    ).toBe("/proximas-ofertas?categoria=parrilla");
    expect(pageHref("/admin", {}, "pagina", 1)).toBe("/admin");
  });

  it("replaces its own page parameter instead of duplicating it", () => {
    expect(
      pageHref(
        "/admin/ofertas",
        { restaurante: "wok", pagina: "2", "pagina-retiradas": "3" },
        "pagina",
        4,
      ),
    ).toBe("/admin/ofertas?restaurante=wok&pagina-retiradas=3&pagina=4");
  });

  it("uses a different page parameter without touching the other one", () => {
    expect(
      pageHref(
        "/admin/ofertas",
        { pagina: "2", "pagina-retiradas": "5" },
        "pagina-retiradas",
        6,
      ),
    ).toBe("/admin/ofertas?pagina=2&pagina-retiradas=6");
  });

  it("leaves out empty and undefined values and encodes spaces", () => {
    expect(
      pageHref("/", { zona: "La Florida", categoria: undefined }, "pagina", 2),
    ).toBe("/?zona=La+Florida&pagina=2");
  });
});
