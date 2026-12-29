"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { clientAddress } from "@/lib/client-address";
import { prisma } from "@/lib/db";
import { errorFields, logEvent } from "@/lib/log";
import { validateRestaurantLocation } from "@/lib/locations/location";
import {
  getCityLocationData,
  getPublicCityBySlug,
} from "@/lib/locations/repository";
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
import { cityPath } from "@/lib/site";

export async function submitRestaurant(
  cityId: string,
  previous: RestaurantSubmissionState,
  formData: FormData,
): Promise<RestaurantSubmissionState> {
  const attempt = previous.status === "idle" ? 1 : previous.attempt + 1;

  const submitted: Record<string, string> = {};
  for (const field of RESTAURANT_SUBMISSION_FIELDS) {
    const value = formData.get(field);
    submitted[field] = typeof value === "string" ? value : "";
  }

  const city = await getPublicCityBySlug(cityId);
  if (city === null) {
    return {
      status: "error",
      message: "Esa ciudad no está disponible.",
      values: submitted,
      attempt,
    };
  }

  const parsed = restaurantSubmission.safeParse({
    ...submitted,
    cityId: city.id,
  });

  if (!parsed.success) {
    return {
      status: "invalid",
      errors: fieldErrors(parsed.error.issues),
      values: submitted,
      attempt,
    };
  }

  const locationData = await getCityLocationData(city.id);
  const location = validateRestaurantLocation(
    {
      cityId: city.id,
      zone: parsed.data.zone,
      neighbourhood: parsed.data.neighbourhood,
    },
    locationData,
  );

  if (!location.ok) {
    return {
      status: "invalid",
      errors: location.errors,
      values: submitted,
      attempt,
    };
  }

  try {
    if (parsed.data.account !== "") {
      const taken = await prisma.restaurant.findUnique({
        where: { account: parsed.data.account },
        select: { cityId: true },
      });

      if (taken !== null) {
        return {
          status: "invalid",
          errors: {
            account:
              taken.cityId === city.id
                ? "Ya tenemos un restaurante con esa cuenta de Instagram."
                : "Esa cuenta ya está registrada en otra ciudad.",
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

    await createRestaurantSubmission({
      ...parsed.data,
      zone: location.zone,
      neighbourhood: location.neighbourhood,
    });
    await pruneRestaurantSubmissionWindows(ip, Date.now());
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_submission.failed", {
      error: errorFields(error),
    });
    return {
      status: "error",
      message:
        "No pudimos guardar tu restaurante ahora mismo. Inténtalo de nuevo.",
      values: submitted,
      attempt,
    };
  }

  redirect(cityPath(city.id, "/agregar-restaurante/gracias"));
}
