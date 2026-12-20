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

// QƏTİ QAYDA: meta teqlərdə belə yalnız "Qoshul" yazılır
const SITE_URL = "https://qoshul.com";
const SITE_URLS = ["https://qoshul.com", "https://qosul-t71r.zai-ai.site"];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Qoshul — B2B Partnyor, Tur və Məkan İdarəetmə Platforması (Qoshul Business)",
    template: "%s | Qoshul",
  },
  description:
    "Qoshul (Qoşul) platforması ilə restoran, kafe, lounge və tur şirkətlərini idarə edin. Qoshul Business və Qoshul Partners B2B paneli — turlar, avtobus oturacaqları, masa rezervasiyası və canlı müştəri yönləndirməsi.",
  keywords: [
    "Qoshul",
    "Qoşul",
    "qoshul.com",
    "qoshul.az",
    "Qoshul Partners",
    "Qoşul Partners",
    "Qoshul Business",
    "Qoşul Business",
    "Qoshul B2B",
    "Qoşul B2B",
    "Qoshul admin panel",
    "Qoshul tətbiq",
    "Qoshul app",
    "Azərbaycan tur platforması",
    "restoran idarəetmə",
    "masa rezervasiyası",
    "tur şirkətləri B2B",
    "avtobus oturacaq rezervasiyası",
  ],
  applicationName: "Qoshul",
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
    siteName: "Qoshul",
    locale: "az_AZ",
    title: "Qoshul — B2B Partnyor, Tur və Məkan İdarəetmə Platforması (Qoshul Business)",
    description:
      "Qoshul (Qoşul) platforması ilə restoran, kafe, lounge və tur şirkətlərini idarə edin. Qoshul Business və Qoshul Partners B2B paneli — turlar, avtobus oturacaqları, masa rezervasiyası və canlı müştəri yönləndirməsi.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Qoshul — B2B Partnyor, Tur və Məkan İdarəetmə Platforması",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Qoshul — B2B Partnyor, Tur və Məkan İdarəetmə Platforması",
    description:
      "Qoshul (Qoşul) platforması — Qoshul Business B2B paneli: turlar, avtobus oturacaqları, masa rezervasiyası və canlı müştəri yönləndirməsi.",
    images: ["/og-image.png"],
  },
  alternates: { canonical: SITE_URL },
  other: {
    "og:url": SITE_URL,
    "og:image": `${SITE_URL}/og-image.png`,
  },
};

// Google üçün strukturlaşdırılmış məlumat — Organization (JSON-LD)
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Qoshul",
  alternateName: ["Qoşul", "Qoshul Business", "Qoshul Partners", "Qoşul Business", "Qoşul Partners", "qoshul.com", "qoshul.az"],
  url: SITE_URL,
  logo: `${SITE_URL}/favicon-192x192.png`,
  description:
    "Qoshul (Qoşul) — B2B Partnyor, Tur və Məkan İdarəetmə Platforması. Restoran, kafe və lounge partnyorları ilə tur şirkətlərini vahid mərkəzdə birləşdirir.",
  sameAs: SITE_URLS.slice(1),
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
