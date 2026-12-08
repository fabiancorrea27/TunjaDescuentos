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
import { errorFields, logEvent } from "@/lib/log";
import { fieldErrors } from "@/lib/offers/submission";
import { offerEdit, type EditState } from "@/lib/moderation/edit";
import { editOffer, restoreOffer, withdrawOffer } from "@/lib/moderation/edit-offer";
import { setOfferModeration } from "@/lib/moderation/queue";
import {
  restaurantDraft,
  restaurantEdit,
  type CreateRestaurantState,
  type EditRestaurantState,
} from "@/lib/restaurants/draft";
import {
  archiveRestaurant,
  createRestaurant,
  editRestaurant,
  unarchiveRestaurant,
} from "@/lib/restaurants/repository";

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
  revalidatePath("/");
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

  revalidatePath(ADMIN_PANEL_PATH);
  revalidatePath(ADMIN_OFFERS_PATH);
  revalidatePath("/");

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

  await write(id.data, { id: session.user.id, email: session.user.email });

  revalidatePath(ADMIN_PANEL_PATH);
  revalidatePath(ADMIN_OFFERS_PATH);
  revalidatePath("/");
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
    neighbourhood: formData.get("neighbourhood"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    await createRestaurant(parsed.data, {
      id: session.user.id,
      email: session.user.email,
    });
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "restaurant_create.failed", {
      restaurantId: parsed.data.id,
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
  revalidatePath("/");
  revalidatePath("/restaurantes");

  return { status: "ok", name: parsed.data.name };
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
    neighbourhood: formData.get("neighbourhood"),
  });

  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    await editRestaurant(id.data, parsed.data, {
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
  revalidatePath("/");
  revalidatePath("/restaurantes");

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

  await write(id.data, { id: session.user.id, email: session.user.email });

  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  revalidatePath("/");
  revalidatePath("/restaurantes");
  revalidatePath("/semana");
}

export async function archiveRestaurantAction(formData: FormData): Promise<void> {
  await changeArchive(formData, archiveRestaurant);
}

export async function unarchiveRestaurantAction(
  formData: FormData,
): Promise<void> {
  await changeArchive(formData, unarchiveRestaurant);
}
