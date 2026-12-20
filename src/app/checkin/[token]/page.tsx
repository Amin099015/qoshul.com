// İctimai QR Check-in səhifəsi — /checkin/[token]
// Müştəri partnyorun sabit QR kodunu oxuyur, adını yazır və gəlişi təsdiqləyir.
// Tokenun yoxlanması və qeydi 100% Rust (qosul-media) tərəfində edilir.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckinConfirmClient } from "@/components/public/CheckinConfirmClient";

export const metadata: Metadata = {
  title: "Gəliş təsdiqi — Qoshul",
  description: "Qoshul tətbiqi ilə gəlişi təsdiqləyin.",
  robots: { index: false, follow: false },
};

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

export default async function CheckinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/checkin/resolve?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    if (!res.ok) notFound();
    const data = (await res.json()) as { partner?: { name?: string; type?: string } };
    if (!data?.partner?.name) notFound();
    return (
      <CheckinConfirmClient
        token={token}
        partnerName={data.partner.name}
        partnerType={data.partner.type ?? "VENUE"}
      />
    );
  } catch {
    notFound();
  }
}
