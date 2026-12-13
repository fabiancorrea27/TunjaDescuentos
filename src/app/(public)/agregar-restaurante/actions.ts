"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { clientAddress } from "@/lib/client-address";
import { prisma } from "@/lib/db";
import { errorFields, logEvent } from "@/lib/log";
import { fieldErrors } from "@/lib/offers/submission";
import {
  consumeRestaurantSubmission,
  pruneRestaurantSubmissionWindows,
} from "@/lib/offers/rate-limit";
import { createRestaurantSubmission } from "@/lib/restaurants/repository";
import {
  RESTAURANT_SUBMISSION_FIELDS,
  restaurantSubmission,
  type RestaurantSubmissionState,
} from "@/lib/restaurants/submission";

export async function submitRestaurant(
  previous: RestaurantSubmissionState,
  formData: FormData,
): Promise<RestaurantSubmissionState> {
  // Derived from the previous state, not from memory: a serverless instance may
  // not be the one that handled the last attempt.
  const attempt = previous.status === "idle" ? 1 : previous.attempt + 1;

  // The raw strings, kept as sent: they are handed back on a rejection so the
  // form can repopulate itself, unsanitised and uncoerced.
  const submitted: Record<string, string> = {};
  for (const field of RESTAURANT_SUBMISSION_FIELDS) {
    const value = formData.get(field);
    submitted[field] = typeof value === "string" ? value : "";
  }

  const parsed = restaurantSubmission.safeParse(submitted);

  if (!parsed.success) {
    return {
      status: "invalid",
      errors: fieldErrors(parsed.error.issues),
      values: submitted,
      attempt,
    };
  }

  try {
    // An account is unique in the directory. Letting the insert decide would
    // surface as a generic failure the visitor cannot fix.
    if (parsed.data.account !== "") {
      const taken = await prisma.restaurant.findUnique({
        where: { account: parsed.data.account },
        select: { id: true },
      });

      if (taken !== null) {
        return {
          status: "invalid",
          errors: {
            account: "Ya tenemos un restaurante con esa cuenta de Instagram.",
          },
          values: submitted,
          attempt,
        };
      }
    }

    const ip = clientAddress(await headers());
    if (!(await consumeRestaurantSubmission(ip))) {
      return {
        status: "error",
        message: "Recibimos varios envíos desde tu conexión. Inténtalo más tarde.",
        values: submitted,
        attempt,
      };
    }

    await createRestaurantSubmission(parsed.data);
    // Expired windows are cleared only after a submission that counts, so the
    // table does not grow one row per IP per hour forever.
    await pruneRestaurantSubmissionWindows(ip, Date.now());
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_submission.failed", {
      error: errorFields(error),
    });
    return {
      status: "error",
      message: "No pudimos guardar tu restaurante ahora mismo. Inténtalo de nuevo.",
      values: submitted,
      attempt,
    };
  }

  // Outside the try on purpose: `redirect` throws NEXT_REDIRECT, so a catch would
  // report a saved submission as failed.
  redirect("/agregar-restaurante/gracias");
}
