import { prisma } from './prisma';
import { AuditAction } from './types/enums';

export interface AuditLogParams {
  tenantId?: string | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: Record<string, unknown> | string | null;
}

export async function logAudit(params: AuditLogParams): Promise<void> {
  try {
    const detailsStr =
      params.details && typeof params.details === 'object'
        ? JSON.stringify(params.details)
        : (params.details as string) || null;

    await prisma.auditLog.create({
      data: {
        tenantId: params.tenantId || null,
        userId: params.userId || null,
        userName: params.userName || null,
        userEmail: params.userEmail || null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId || null,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
        details: detailsStr,
      },
    });
  } catch (error) {
    console.error('Falha ao registrar log de auditoria:', error);
  }
}
