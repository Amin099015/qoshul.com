// QR kod generatoru — /api/qr?data=...&size=...
// Vitrin kartlarının "Qoshul tətbiqində aç" modalı və rezervasiya bilet QR-ları üçün.
import QRCode from "qrcode";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const data = searchParams.get("data") || "https://qoshul.com";
  const size = Math.min(Math.max(parseInt(searchParams.get("size") || "200", 10), 80), 600);

  const svg = await QRCode.toString(data, {
    type: "svg",
    width: size,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
