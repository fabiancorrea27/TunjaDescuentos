"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { signIn, type SignInState } from "@/app/admin/actions";

const initialState: SignInState = null;

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Entrando…" : "Entrar"}
    </button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(signIn, initialState);
  // Controlled: a form action resets uncontrolled fields when it settles, which
  // emptied the email after a failed attempt and left the retry unsubmittable.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const invalid = state?.error !== undefined && state?.error !== null;

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-ink text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          aria-describedby={invalid ? "sign-in-error" : undefined}
          aria-invalid={invalid || undefined}
          autoComplete="email"
          className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
          id="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-ink text-sm font-medium" htmlFor="password">
          Contraseña
        </label>
        <input
          aria-describedby={invalid ? "sign-in-error" : undefined}
          aria-invalid={invalid || undefined}
          autoComplete="current-password"
          className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
          id="password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </div>

      {state?.error ? (
        <p className="text-danger text-sm" id="sign-in-error" role="alert">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
