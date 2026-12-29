import type { Metadata } from "next";
import "./globals.css";

import { siteDescription, siteName, siteUrl } from "@/lib/site";

const defaultTitle =
  "Ofertas y descuentos de restaurantes en Colombia · MordisCO";
const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s · ${siteName}`,
  },
  description: siteDescription,
  ...(googleSiteVerification
    ? { verification: { google: googleSiteVerification } }
    : {}),
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName,
    url: "/",
    title: defaultTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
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
