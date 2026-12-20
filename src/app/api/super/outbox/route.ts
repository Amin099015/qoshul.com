// GET /api/super/outbox — Göndərilmiş e-poçtların izlənməsi (sandbox: real SMTP əvəzinə outbox)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET() {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const emails = await prisma.emailOutbox.findMany({
    orderBy: { sentAt: "desc" },
    take: 200,
  });

  return NextResponse.json(
    emails.map((e) => ({
      id: e.id,
      to: e.toEmail,
      subject: e.subject,
      kind: e.kind,
      preview: e.bodyText.slice(0, 260),
      body: e.bodyText,
      sentAt: e.sentAt.toISOString(),
    }))
  );
}
