// POST/GET /api/cron/reminders — xarici scheduler üçün.
// Authorization: Bearer $CRON_SECRET. Sandbox-da CRON_SECRET yoxdursa 503.
import { NextResponse } from "next/server";
import { runDueReminders } from "@/lib/reminders";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET təyin edilməyib." }, { status: 503 });
  }
  const auth = req.headers.get("authorization") || "";
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Qadağandır." }, { status: 403 });
  }
  await runDueReminders();
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}

export const POST = GET;
