"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";

import { errorFields, logEvent } from "@/lib/log";
import { consumeSubmission } from "@/lib/offers/rate-limit";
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
    restaurantName: formData.get("restaurantName"),
    category: formData.get("category"),
    zone: formData.get("zone"),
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
    if (!(await consumeSubmission(await clientIp()))) {
      return {
        status: "error",
        message: "Recibimos varios envíos desde tu conexión. Inténtalo más tarde.",
      };
    }

    await saveSubmission(parsed.data);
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
