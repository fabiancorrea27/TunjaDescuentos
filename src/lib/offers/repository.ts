import { prisma } from "@/lib/db";

import type { OfferReader } from "./offer-reader";
import { PrismaOfferRepository } from "./prisma-repository";

export type { OfferReader } from "./offer-reader";

export const offerReader: OfferReader = new PrismaOfferRepository(prisma);
