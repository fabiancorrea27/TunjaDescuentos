import type { Metadata } from "next";
import "./globals.css";

import { siteDescription, siteName, siteUrl } from "@/lib/site";

const defaultTitle = `${siteName} · ofertas de restaurantes en Tunja`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s · ${siteName}`,
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName,
    title: defaultTitle,
    description: siteDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
