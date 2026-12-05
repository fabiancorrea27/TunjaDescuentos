"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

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
  SUBMISSION_FIELDS,
  type SubmissionState,
} from "@/lib/offers/submission";

async function clientIp(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
}

export async function submitOffer(
  previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  // Derived from the previous state, not from memory: a serverless instance
  // may not be the one that handled the last attempt.
  const attempt = previous.status === "invalid" ? previous.attempt + 1 : 1;

  // The raw strings, kept as sent: they are handed back on a rejection so the
  // form can repopulate itself, unsanitised and uncoerced.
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
        values: submitted,
        attempt,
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

  // Outside the try on purpose: `redirect` works by throwing NEXT_REDIRECT, and
  // a catch around it would swallow the navigation and report a failure for a
  // submission that had already been saved.
  //
  // A redirect, not `{ status: "ok" }`: without JavaScript the returned state
  // travels only inside the RSC script, so the confirmation never rendered and
  // the form came back empty right after saving. A GET of this page renders for
  // both worlds, and a reload cannot resubmit.
  redirect("/enviar/gracias");
}
