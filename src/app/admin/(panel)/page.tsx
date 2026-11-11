import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Panel",
  robots: { index: false, follow: false },
};

export default function AdminHome() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Panel</h1>
      <p className="text-muted mt-2 max-w-prose text-sm">
        Sesión activa. La cola de moderación llega con la historia 3.2; por
        ahora este panel solo confirma que el acceso funciona.
      </p>
    </main>
  );
}
