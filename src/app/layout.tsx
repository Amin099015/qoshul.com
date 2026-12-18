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
export const metadata: Metadata = {
  title: {
    default: "Qoşul — Məkanlar və Tur Şirkətləri üçün B2B Platforma",
    template: "%s | Qoşul",
  },
  description:
    "Məkanlar və tur şirkətləri üçün vahid B2B idarəetmə mərkəzi. Partnyor profiliniz ictimai vitrində görünür, minlərlə istifadəçi Qoşul mobil tətbiqindən birbaşa sizə qoşulur.",
  applicationName: "Qoşul",
  openGraph: {
    title: "Qoşul — Biznesini idarə et, boş yerlərini canlı doldur",
    description:
      "Məkanlar və tur şirkətləri üçün vahid B2B idarəetmə mərkəzi — rezervasiyalar, avtobus oturacaq xəritəsi, masa idarəetməsi və QR check-in.",
    siteName: "Qoşul",
    locale: "az_AZ",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="az">
      <body className={`${inter.variable} ${jakarta.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
