// Audit jurnalı — Bölmə 8: kim, nə vaxt, nə etdi (dəyişdirilməz tarixçə)
import { prisma } from "./prisma";

export async function audit(opts: {
  actorId?: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: opts.actorId,
      actorEmail: opts.actorEmail,
      action: opts.action,
      entityType: opts.entityType,
      entityId: opts.entityId,
      metadataJson: opts.metadata ? JSON.stringify(opts.metadata) : undefined,
    },
  });
}
