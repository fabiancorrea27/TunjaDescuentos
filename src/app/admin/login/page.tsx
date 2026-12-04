import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar al panel",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Panel</h1>
      <p className="text-muted mt-2 max-w-[45ch] text-sm text-pretty">
        Entra con tu email y tu contraseña.
      </p>

      <LoginForm />

      <p className="text-muted border-line mt-8 border-t pt-4 text-sm">
        <Link
          className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
          href="/"
        >
          Volver al sitio
        </Link>
      </p>
    </main>
  );
}
