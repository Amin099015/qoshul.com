// GET /api/partner/reservations/export — Excel (.xlsx) / CSV ixracı (Bölmə 7.4: İxrac)
// Avtobus sürücüsü və bələdçi üçün sərnişin siyahısı.
import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: { tours: { select: { id: true, title: true } }, venues: { select: { id: true, name: true } } },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const tourId = searchParams.get("tourId"); // konkret tur üçün filtr
  const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";

  const targetType = partner.type === "TOUR" ? "TOUR" : "VENUE";
  let targetIds = targetType === "TOUR" ? partner.tours.map((t) => t.id) : partner.venues.map((v) => v.id);
  if (tourId) targetIds = [tourId];

  const titleById = new Map<string, string>([
    ...partner.tours.map((t): [string, string] => [t.id, t.title]),
    ...partner.venues.map((v): [string, string] => [v.id, v.name]),
  ]);

  const reservations = await prisma.reservation.findMany({
    where: { targetType, targetId: { in: targetIds } },
    orderBy: { createdAt: "desc" },
  });

  const rows = reservations.map((r) => ({
    "Rezervasiya ID": r.id.slice(0, 8).toUpperCase(),
    "Tur / Məkan": titleById.get(r.targetId) ?? "—",
    "Oturacaq №": r.seatNumber ?? "",
    "İştirakçı adı": r.customerName,
    "Telefon": r.customerPhone ?? "",
    "Mənbə": r.source === "APP" ? "Qoshul App" : "Oflayn",
    "Status": r.status === "CONFIRMED" ? "Təsdiqləndi" : r.status === "CHECKED_IN" ? "İştirak etdi / Gəldi" : "Ləğv edildi",
    "Check-in vaxtı": r.checkedInAt ? r.checkedInAt.toLocaleString("az") : "",
    "Tarix": r.createdAt.toLocaleString("az"),
  }));

  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ "Rezervasiya ID": "—", "İştirakçı adı": "Rezervasiya yoxdur" }]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sərnişin siyahısı");

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `qosul-rezervasiyalar-${stamp}.${format}`;

  if (format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(ws, { FS: ";" });
    return new NextResponse("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
