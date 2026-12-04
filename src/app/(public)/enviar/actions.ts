"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";

import { errorFields, logEvent } from "@/lib/log";
import { prisma } from "@/lib/db";
import {
  consumeSubmission,
  pruneSubmissionWindows,
} from "@/lib/offers/rate-limit";
import { saveSubmission } from "@/lib/offers/submit";
import {
  offerSubmission,
  fieldErrors,
  type SubmissionState,
} from "@/lib/offers/submission";

async function clientIp(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
}

export async function submitOffer(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const parsed = offerSubmission.safeParse({
    restaurantId: formData.get("restaurantId"),
    contact: formData.get("contact"),
    title: formData.get("title"),
    description: formData.get("description"),
    conditions: formData.get("conditions"),
    type: formData.get("type"),
    value: formData.get("value"),
    validFrom: formData.get("validFrom"),
    validTo: formData.get("validTo"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    // The id comes from the client, so it is checked against the catalogue
    // before anything is written. Without this a request could guess an id and
    // write an offer for a restaurant that does not exist.
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: parsed.data.restaurantId },
      select: { id: true },
    });

    if (restaurant === null) {
      return {
        status: "invalid",
        errors: { restaurantId: "Ese restaurante no está en el directorio." },
      };
    }

    const ip = await clientIp();
    if (!(await consumeSubmission(ip))) {
      return {
        status: "error",
        message: "Recibimos varios envíos desde tu conexión. Inténtalo más tarde.",
      };
    }

    await saveSubmission(restaurant.id, parsed.data);
    // Expired windows are cleared only after a submission that counts, so the
    // table does not grow one row per IP per hour forever.
    await pruneSubmissionWindows(ip, Date.now());
    return { status: "ok" };
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "submission.failed", {
      error: errorFields(error),
    });
    return {
      status: "error",
      message: "No pudimos guardar tu oferta ahora mismo. Inténtalo de nuevo.",
    };
  }
}
