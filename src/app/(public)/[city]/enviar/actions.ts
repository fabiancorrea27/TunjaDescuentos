"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { clientAddress } from "@/lib/client-address";
import { errorFields, logEvent } from "@/lib/log";
import { getPublicCityBySlug } from "@/lib/locations/repository";
import {
  consumeSubmission,
  pruneSubmissionWindows,
} from "@/lib/offers/rate-limit";
import { findSubmittableRestaurant, saveSubmission } from "@/lib/offers/submit";
import {
  offerSubmission,
  fieldErrors,
  SUBMISSION_FIELDS,
  type SubmissionState,
} from "@/lib/offers/submission";
import { cityPath } from "@/lib/site";

export async function submitOffer(
  cityId: string,
  previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const city = await getPublicCityBySlug(cityId);
  if (city === null) {
    return { status: "error", message: "Esa ciudad no está disponible." };
  }

  const attempt = previous.status === "invalid" ? previous.attempt + 1 : 1;

  const submitted: Record<string, string> = {};
  for (const field of SUBMISSION_FIELDS) {
    const value = formData.get(field);
    submitted[field] = typeof value === "string" ? value : "";
  }

  const parsed = offerSubmission.safeParse(submitted);

  if (!parsed.success) {
    return {
      status: "invalid",
      errors: fieldErrors(parsed.error.issues),
      values: submitted,
      attempt,
    };
  }

  try {
    const restaurant = await findSubmittableRestaurant(
      city.id,
      parsed.data.restaurantId,
    );

    if (restaurant === null) {
      return {
        status: "invalid",
        errors: {
          restaurantId: "Ese restaurante no está en el directorio de esta ciudad.",
        },
        values: submitted,
        attempt,
      };
    }

    const ip = clientAddress(await headers());
    if (!(await consumeSubmission(ip))) {
      return {
        status: "error",
        message: "Recibimos varios envíos desde tu conexión. Inténtalo más tarde.",
      };
    }

    await saveSubmission(restaurant.id, parsed.data);
    await pruneSubmissionWindows(ip, Date.now());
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

  redirect(cityPath(city.id, "/enviar/gracias"));
}
