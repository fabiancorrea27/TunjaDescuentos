import { CatalogOfferRepository } from "./catalog-repository";
import type { Catalog } from "./types";

export class InMemoryOfferRepository extends CatalogOfferRepository {
  constructor(private readonly catalog: Catalog) {
    super();
  }

  protected async loadCatalog(): Promise<Catalog> {
    return this.catalog;
  }
}
