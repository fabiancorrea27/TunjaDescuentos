"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ADMIN_LOGIN_PATH, ADMIN_PANEL_PATH } from "@/lib/auth/admin-access";
import { auth } from "@/lib/auth/config";
import { getAdminSession } from "@/lib/auth/session";
import { setOfferModeration } from "@/lib/moderation/queue";

export type SignInState = { error: string } | null;

const credentials = z.object({
  email: z.email(),
  password: z.string().min(1),
});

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

  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password },
      headers: await headers(),
    });
  } catch (error) {
    // A rejected credential is 400/401 (statusCode is the number; status is the
    // code name). Anything else is ours to investigate.
    if (isAPIError(error) && (error.statusCode === 400 || error.statusCode === 401)) {
      return { error: "Email o contraseña incorrectos." };
    }

    console.error("sign-in failed", error);
    return { error: "No se pudo iniciar sesión ahora mismo. Inténtalo de nuevo." };
  }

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
