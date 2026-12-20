import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jakarta",
  display: "swap",
});

// QƏTİ QAYDA: meta teqlərdə belə yalnız "Qoşul" yazılır
const SITE_URL = "https://qosul-t71r.zai-ai.site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Qoşul — Turlar və Məkanlar üçün B2B İdarəetmə Platforması",
    template: "%s | Qoşul",
  },
  description:
    "Məkanlar və tur şirkətləri üçün vahid B2B idarəetmə mərkəzi. Partnyor profiliniz ictimai vitrində görünür, minlərlə istifadəçi Qoşul mobil tətbiqindən birbaşa sizə qoşulur.",
  applicationName: "Qoşul",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Qoşul",
    locale: "az_AZ",
    title: "Qoşul — Turlar və Məkanlar üçün B2B İdarəetmə Platforması",
    description:
      "Məkanlar və tur şirkətləri üçün vahid B2B idarəetmə mərkəzi — rezervasiyalar, avtobus oturacaq xəritəsi, masa idarəetməsi və QR check-in.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Qoşul — Turlar və Məkanlar üçün B2B İdarəetmə Platforması",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Qoşul — Turlar və Məkanlar üçün B2B İdarəetmə Platforması",
    description:
      "Məkanlar və tur şirkətləri üçün vahid B2B idarəetmə mərkəzi — rezervasiyalar, QR check-in və real vaxt oturacaq xəritəsi.",
    images: ["/og-image.png"],
  },
};

// Google üçün strukturlaşdırılmış məlumat — Organization (JSON-LD)
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Qoşul",
  url: SITE_URL,
  logo: `${SITE_URL}/favicon-192x192.png`,
  description:
    "Turlar və Məkanlar üçün B2B İdarəetmə Platforması — restoran, kafe və lounge partnyorları ilə tur şirkətlərini vahid mərkəzdə birləşdirir.",
  sameAs: [],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="az">
      <body className={`${inter.variable} ${jakarta.variable} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
