import catalogJson from "@/data/fixture-catalog.json";

import type { Catalog } from "./types";
import { catalogSchema } from "./validation";

// Invented restaurants and offers, so the tests have a catalogue without the
// repository carrying the real business data. Ids are stable because several
// specs assert on them.
export const fixtureCatalog: Catalog = catalogSchema.parse(catalogJson);
