"use server";

import * as Sentry from "@sentry/nextjs";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  ADMIN_HISTORY_PATH,
  ADMIN_LOGIN_PATH,
  ADMIN_OFFERS_PATH,
  ADMIN_PANEL_PATH,
  ADMIN_RESTAURANTS_PATH,
} from "@/lib/auth/admin-access";
import { auth } from "@/lib/auth/config";
import {
  clearSignInAttempts,
  consumeSignInAttempt,
} from "@/lib/auth/login-rate-limit";
import { getAdminSession } from "@/lib/auth/session";
import { clientAddress } from "@/lib/client-address";
import { prisma } from "@/lib/db";
import { errorFields, logEvent } from "@/lib/log";
import { validateRestaurantLocation } from "@/lib/locations/location";
import { getCityLocationData } from "@/lib/locations/repository";
import { fieldErrors } from "@/lib/offers/submission";
import { offerEdit, type EditState } from "@/lib/moderation/edit";
import { editOffer, restoreOffer, withdrawOffer } from "@/lib/moderation/edit-offer";
import { setOfferModeration } from "@/lib/moderation/queue";
import {
  APPROVE_RESTAURANT_FIELDS,
  restaurantDraft,
  restaurantEdit,
  type ApproveRestaurantState,
  type CreateRestaurantState,
  type EditRestaurantState,
} from "@/lib/restaurants/draft";
import {
  approveRestaurantSubmission,
  rejectRestaurantSubmission,
  restoreRestaurantSubmission,
} from "@/lib/restaurants/moderation";
import {
  archiveRestaurant,
  createRestaurant,
  editRestaurant,
  unarchiveRestaurant,
} from "@/lib/restaurants/repository";
import { revalidateCity } from "@/lib/revalidate";

async function offerCityId(id: string): Promise<string | null> {
  const row = await prisma.offer.findUnique({
    where: { id },
    select: { restaurant: { select: { cityId: true } } },
  });
  return row?.restaurant.cityId ?? null;
}

async function restaurantCityId(id: string): Promise<string | null> {
  const row = await prisma.restaurant.findUnique({
    where: { id },
    select: { cityId: true },
  });
  return row?.cityId ?? null;
}

export type SignInState = { error: string } | null;

const credentials = z.object({
  email: z.email(),
  password: z.string().min(1),
});

const TOO_MANY_ATTEMPTS =
  "Demasiados intentos. Espera unos minutos y vuelve a probar.";

export async function signIn(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Escribe tu email y tu contraseña." };
  }

  const requestHeaders = await headers();
  const ip = clientAddress(requestHeaders);

  // auth.api.signInEmail skips the router that holds config.ts's rateLimit, so
  // without this counter the admin password is guessable at line speed. It fails
  // closed, and a counter failure is not reported as a wrong password.
  try {
    if (!(await consumeSignInAttempt(parsed.data.email, ip))) {
      logEvent("warn", "sign_in.throttled", { email: parsed.data.email });
      return { error: TOO_MANY_ATTEMPTS };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "sign_in.throttle_failed", {
      error: errorFields(error),
    });
    return { error: "No se pudo iniciar sesión ahora mismo. Inténtalo de nuevo." };
  }

  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password },
      headers: requestHeaders,
    });
  } catch (error) {
    // A rejected credential is 400/401 (statusCode is the number; status is the
    // code name). Anything else is ours to investigate.
    if (isAPIError(error) && (error.statusCode === 400 || error.statusCode === 401)) {
      return { error: "Email o contraseña incorrectos." };
    }

    Sentry.captureException(error);
    logEvent("error", "sign_in.failed", {
      error: errorFields(error),
    });
    return { error: "No se pudo iniciar sesión ahora mismo. Inténtalo de nuevo." };
  }

  // Outside the try above: a failure to clear must not turn a successful
  // sign-in into an error screen.
  await clearSignInAttempts(parsed.data.email, ip).catch((error: unknown) => {
    Sentry.captureException(error);
    logEvent("error", "sign_in.clear_attempts_failed", {
      error: errorFields(error),
    });
  });

  redirect(ADMIN_PANEL_PATH);
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect(ADMIN_LOGIN_PATH);
}

const moderationInput = z.object({
  id: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export async function moderateOffer(formData: FormData): Promise<void> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const parsed = moderationInput.safeParse({
    id: formData.get("id"),
    decision: formData.get("decision"),
  });

  if (!parsed.success) {
    return;
  }

  await setOfferModeration(parsed.data.id, parsed.data.decision, {
    id: session.user.id,
    email: session.user.email,
  });

  // Both pages are dynamic, so only the client Router Cache needs clearing.
  revalidatePath(ADMIN_PANEL_PATH);
  revalidatePath(ADMIN_OFFERS_PATH);
  const cityId = await offerCityId(parsed.data.id);
  if (cityId !== null) {
    revalidateCity(cityId);
  }
}

export async function saveOfferEdit(
  _previous: EditState,
  formData: FormData,
): Promise<EditState> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) {
    return { status: "error", message: "No sabemos qué oferta editar." };
  }

  const parsed = offerEdit.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    conditions: formData.get("conditions"),
    value: formData.get("value"),
    validFrom: formData.get("validFrom"),
    validTo: formData.get("validTo"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    await editOffer(id.data, parsed.data, {
      id: session.user.id,
      email: session.user.email,
    });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "offer_edit.failed", {
      offerId: id.data,
      error: errorFields(error),
    });
    return {
      status: "error",
      message: "No se pudo guardar el cambio ahora mismo. Inténtalo de nuevo.",
    };
  }

  const cityId = await offerCityId(id.data);
  revalidatePath(ADMIN_PANEL_PATH);
  revalidatePath(ADMIN_OFFERS_PATH);
  if (cityId !== null) {
    revalidateCity(cityId);
  }

  return { status: "ok" };
}

// Withdraw and restore differ only in the write, so the session check, the id
// parse and the cache clearing live here once.
async function changePublication(
  formData: FormData,
  write: (id: string, actor: { id: string; email: string }) => Promise<void>,
): Promise<void> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) {
    return;
  }

  const cityId = await offerCityId(id.data);
  await write(id.data, { id: session.user.id, email: session.user.email });

  revalidatePath(ADMIN_PANEL_PATH);
  revalidatePath(ADMIN_OFFERS_PATH);
  if (cityId !== null) {
    revalidateCity(cityId);
  }
}

export async function withdrawPublishedOffer(formData: FormData): Promise<void> {
  await changePublication(formData, withdrawOffer);
}

export async function restorePublishedOffer(formData: FormData): Promise<void> {
  await changePublication(formData, restoreOffer);
}

export async function createRestaurantAction(
  _previous: CreateRestaurantState,
  formData: FormData,
): Promise<CreateRestaurantState> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const parsed = restaurantDraft.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    account: formData.get("account"),
    category: formData.get("category"),
    cityId: formData.get("cityId"),
    zone: formData.get("zone"),
    neighbourhood: formData.get("neighbourhood"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  const locationData = await getCityLocationData(parsed.data.cityId);
  const location = validateRestaurantLocation(
    {
      cityId: parsed.data.cityId,
      zone: parsed.data.zone,
      neighbourhood: parsed.data.neighbourhood,
    },
    locationData,
  );
  if (!location.ok) {
    return { status: "invalid", errors: location.errors };
  }

  const draft = {
    ...parsed.data,
    zone: location.zone,
    neighbourhood: location.neighbourhood,
  };

  try {
    await createRestaurant(draft, {
      id: session.user.id,
      email: session.user.email,
    });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_create.failed", {
      restaurantId: draft.id,
      error: errorFields(error),
    });
    return {
      status: "error",
      message:
        "No se pudo crear el restaurante. Revisa que el identificador y la cuenta no estén en uso.",
    };
  }

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  revalidateCity(draft.cityId);

  return { status: "ok", name: draft.name };
}

export async function saveRestaurantEdit(
  _previous: EditRestaurantState,
  formData: FormData,
): Promise<EditRestaurantState> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) {
    return { status: "error", message: "No sabemos qué restaurante editar." };
  }

  const parsed = restaurantEdit.safeParse({
    name: formData.get("name"),
    account: formData.get("account"),
    category: formData.get("category"),
    cityId: formData.get("cityId"),
    zone: formData.get("zone"),
    neighbourhood: formData.get("neighbourhood"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  const existing = await prisma.restaurant.findUnique({
    where: { id: id.data },
    select: { cityId: true, zone: true, neighbourhood: true },
  });
  if (existing === null) {
    return { status: "error", message: "El restaurante no existe." };
  }

  const locationData = await getCityLocationData(parsed.data.cityId);
  const location = validateRestaurantLocation(
    {
      cityId: parsed.data.cityId,
      zone: parsed.data.zone,
      neighbourhood: parsed.data.neighbourhood,
    },
    locationData,
    existing,
  );
  if (!location.ok) {
    return { status: "invalid", errors: location.errors };
  }

  const edit = {
    ...parsed.data,
    zone: location.zone,
    neighbourhood: location.neighbourhood,
  };

  try {
    await editRestaurant(id.data, edit, {
      id: session.user.id,
      email: session.user.email,
    });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_edit.failed", {
      restaurantId: id.data,
      error: errorFields(error),
    });
    return {
      status: "error",
      message:
        "No se pudo guardar el cambio. Revisa que la cuenta no esté ya en uso.",
    };
  }

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  revalidateCity(existing.cityId);
  if (edit.cityId !== existing.cityId) {
    revalidateCity(edit.cityId);
  }

  return { status: "ok" };
}

async function changeArchive(
  formData: FormData,
  write: (id: string, actor: { id: string; email: string }) => Promise<void>,
): Promise<void> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) {
    return;
  }

  const cityId = await restaurantCityId(id.data);
  await write(id.data, { id: session.user.id, email: session.user.email });

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  if (cityId !== null) {
    revalidateCity(cityId);
  }
}

export async function archiveRestaurantAction(formData: FormData): Promise<void> {
  await changeArchive(formData, archiveRestaurant);
}

export async function unarchiveRestaurantAction(
  formData: FormData,
): Promise<void> {
  await changeArchive(formData, unarchiveRestaurant);
}

// Approving carries the fields a moderator may have corrected, including the
// slug, so it is the one review decision that returns per-field errors. The raw
// values ride back with those errors: a failed correction must not be retyped.
export async function approveRestaurantAction(
  previous: ApproveRestaurantState,
  formData: FormData,
): Promise<ApproveRestaurantState> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const attempt =
    previous.status === "invalid" || previous.status === "error"
      ? previous.attempt + 1
      : 1;

  const submitted: Record<string, string> = {};
  for (const field of APPROVE_RESTAURANT_FIELDS) {
    const value = formData.get(field);
    submitted[field] = typeof value === "string" ? value : "";
  }

  const originalId = z.string().min(1).safeParse(formData.get("originalId"));
  if (!originalId.success) {
    return {
      status: "error",
      message: "No sabemos qué restaurante aprobar.",
      values: submitted,
      attempt,
    };
  }

  const parsed = restaurantDraft.safeParse(submitted);

  if (!parsed.success) {
    return {
      status: "invalid",
      errors: fieldErrors(parsed.error.issues),
      values: submitted,
      attempt,
    };
  }

  const existing = await prisma.restaurant.findUnique({
    where: { id: originalId.data },
    select: { cityId: true, zone: true, neighbourhood: true },
  });
  if (existing === null) {
    return {
      status: "error",
      message: "La propuesta ya no existe.",
      values: submitted,
      attempt,
    };
  }

  const locationData = await getCityLocationData(parsed.data.cityId);
  const location = validateRestaurantLocation(
    {
      cityId: parsed.data.cityId,
      zone: parsed.data.zone,
      neighbourhood: parsed.data.neighbourhood,
    },
    locationData,
    existing,
  );
  if (!location.ok) {
    return {
      status: "invalid",
      errors: location.errors,
      values: submitted,
      attempt,
    };
  }

  const draft = {
    ...parsed.data,
    zone: location.zone,
    neighbourhood: location.neighbourhood,
  };

  try {
    // The row is still pending, so both unique columns are checked before the
    // write: the generic Prisma failure would not tell the moderator which one.
    if (draft.id !== originalId.data) {
      const slugTaken = await prisma.restaurant.findUnique({
        where: { id: draft.id },
        select: { id: true },
      });

      if (slugTaken !== null) {
        return {
          status: "invalid",
          errors: { id: "Ya hay un restaurante con ese identificador." },
          values: submitted,
          attempt,
        };
      }
    }

    if (draft.account !== "") {
      const accountTaken = await prisma.restaurant.findFirst({
        where: { account: draft.account, NOT: { id: originalId.data } },
        select: { id: true },
      });

      if (accountTaken !== null) {
        return {
          status: "invalid",
          errors: { account: "Ya hay un restaurante con esa cuenta." },
          values: submitted,
          attempt,
        };
      }
    }

    await approveRestaurantSubmission(originalId.data, draft, {
      id: session.user.id,
      email: session.user.email,
    });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_approve.failed", {
      restaurantId: originalId.data,
      error: errorFields(error),
    });
    return {
      status: "error",
      message:
        "No se pudo aprobar el restaurante. Revisa que el identificador y la cuenta no estén en uso.",
      values: submitted,
      attempt,
    };
  }

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  revalidateCity(existing.cityId);
  if (draft.cityId !== existing.cityId) {
    revalidateCity(draft.cityId);
  }

  return { status: "ok" };
}

async function changeRestaurantModeration(
  formData: FormData,
  write: (
    id: string,
    actor: { id: string; email: string },
  ) => Promise<void>,
): Promise<void> {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) {
    return;
  }

  const cityId = await restaurantCityId(id.data);
  await write(id.data, { id: session.user.id, email: session.user.email });

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  if (cityId !== null) {
    revalidateCity(cityId);
  }
}

export async function rejectRestaurantAction(
  formData: FormData,
): Promise<void> {
  await changeRestaurantModeration(formData, rejectRestaurantSubmission);
}

export async function restoreRestaurantAction(
  formData: FormData,
): Promise<void> {
  await changeRestaurantModeration(formData, restoreRestaurantSubmission);
}
