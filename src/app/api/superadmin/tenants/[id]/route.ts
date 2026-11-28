import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { canDeleteEntity } from '@/lib/dependency-check';
import { AuditAction, UserRole } from '@/lib/types/enums';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { id } = params;

  // 1. Verificação de dependência (Regra do Usuário)
  const dependencyCheck = await canDeleteEntity('Tenant', id);
  if (!dependencyCheck.canDelete) {
    return NextResponse.json({ error: dependencyCheck.reason }, { status: 400 });
  }

  // 2. Exclusão Lógica Obrigatória
  const deleted = await prisma.tenant.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
  });

  await logAudit({
    tenantId: deleted.id,
    userId: session.id,
    userName: session.name,
    userEmail: session.email,
    action: AuditAction.EXCLUSAO_LOGICA,
    entity: 'Tenant',
    entityId: deleted.id,
    details: {
      name: deleted.name,
      slug: deleted.slug,
      message: 'Tenant excluído logicamente pelo Superadmin',
    },
  });

  return NextResponse.json({ success: true, message: 'Tenant excluído logicamente com sucesso.' });
}
