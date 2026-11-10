import catalogJson from "@/data/offers.json";

import type { Catalog } from "./types";
import { catalogSchema } from "./validation";

export const fixtureCatalog: Catalog = catalogSchema.parse(catalogJson);
