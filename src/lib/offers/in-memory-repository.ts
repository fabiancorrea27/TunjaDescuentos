import { CatalogOfferRepository } from "./catalog-repository";
import type { Catalog } from "./types";

export class InMemoryOfferRepository extends CatalogOfferRepository {
  constructor(private readonly catalog: Catalog) {
    super();
  }

  protected async loadCatalog(cityId: string): Promise<Catalog> {
    void cityId;
    return this.catalog;
  }
}
