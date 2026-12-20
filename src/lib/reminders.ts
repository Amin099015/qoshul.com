// Avtomatik yeniləmə xatırlatmaları — 30 günlük müddət üçün.
// Bitməyə 5 gün qalan və bitmə günü partnyora e-poçt göndərilir.
// Panellər açılarkən çağırılır; xarici cron üçün /api/cron/reminders var.
import { prisma } from "./prisma";
import { audit } from "./audit";
import { sendRenewalReminderEmail, sendSubscriptionExpiredEmail } from "./email";

const DAY_MS = 86400000;

export async function runDueReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 5 * DAY_MS);

  // 5 gün qalan
  const dueSoon = await prisma.subscription.findMany({
    where: { status: "ACTIVE", endAt: { lte: soon }, reminder5SentAt: null },
    include: { plan: true, partner: { include: { owner: true } } },
  });

  for (const s of dueSoon) {
    const daysLeft = Math.ceil((s.endAt.getTime() - now.getTime()) / DAY_MS);
    if (daysLeft > 5) continue;
    if (!s.partner.owner?.email) continue;
    await sendRenewalReminderEmail({
      email: s.partner.owner.email,
      planName: s.plan.name,
      amountAzn: s.amountAzn,
      daysLeft,
      endAt: s.endAt,
    });
    await prisma.subscription.update({
      where: { id: s.id },
      data: { reminder5SentAt: now },
    });
    await audit({
      actorEmail: "system@qoshul.com",
      action: "REMINDER_SENT",
      entityType: "subscription",
      entityId: s.id,
      metadata: { partnerId: s.partnerId, daysLeft, plan: s.plan.code },
    });
  }

  // Müddəti bitmiş, hələ bağlanmamış
  const expired = await prisma.subscription.findMany({
    where: { status: "ACTIVE", endAt: { lt: now }, reminderExpiredSentAt: null },
    include: { plan: true, partner: { include: { owner: true } } },
  });

  for (const s of expired) {
    if (s.partner.owner?.email) {
      await sendSubscriptionExpiredEmail({
        email: s.partner.owner.email,
        planName: s.plan.name,
        endAt: s.endAt,
      });
    }
    await prisma.subscription.update({
      where: { id: s.id },
      data: { status: "EXPIRED", reminderExpiredSentAt: now },
    });
    await audit({
      actorEmail: "system@qoshul.com",
      action: "SUBSCRIPTION_EXPIRED",
      entityType: "subscription",
      entityId: s.id,
      metadata: { partnerId: s.partnerId, plan: s.plan.code, endAt: s.endAt.toISOString() },
    });
  }
}
