import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ofertas Tunja",
  description: "Ofertas de restaurantes de Tunja, actualizadas desde Instagram.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
