import type { Metadata } from "next";
import { QrCheckinClient } from "@/components/panel/QrCheckinClient";

export const metadata: Metadata = {
  title: "QR Check-in lövhəsi — Qoshul",
  description:
    "Partnyorun sabit, unikal QR kodu: müştəri telefonla oxuyur, panel gəlişləri real vaxtda göstərir.",
};

export default function PanelQrPage() {
  return (
    <div className="py-2">
      <QrCheckinClient />
    </div>
  );
}
