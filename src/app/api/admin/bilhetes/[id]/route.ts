import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { canDeleteEntity } from '@/lib/dependency-check';
import { AuditAction, BilheteStatus, UserRole } from '@/lib/types/enums';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode ter acesso direto aos bilhetes de tenants
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à aprovação ou alteração de bilhetes de tenants.' },
      { status: 403 }
    );
  }

  if (session.role !== UserRole.ADMIN || !session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador da organização/tenant.' },
      { status: 403 }
    );
  }

  const { id } = params;
  const body = await req.json();
  const { action, reason, scope = 'GROUP' } = body; // action: 'APROVAR' | 'REJEITAR', scope: 'GROUP' | 'SINGLE'

  const bilhete = await prisma.bilhete.findUnique({
    where: { id },
    include: { rifa: true },
  });

  if (!bilhete) {
    return NextResponse.json({ error: 'Bilhete não encontrado' }, { status: 404 });
  }

  // Administrador exclusivo do seu tenant
  if (bilhete.rifa.tenantId !== session.tenantId) {
    return NextResponse.json(
      { error: 'Você só pode gerenciar bilhetes da sua própria organização.' },
      { status: 403 }
    );
  }

  const isGroupAction = scope === 'GROUP' && Boolean(bilhete.purchaseGroupId);
  const whereClause = isGroupAction
    ? { purchaseGroupId: bilhete.purchaseGroupId! }
    : { id };

  if (action === 'APROVAR') {
    const now = new Date();

    await prisma.bilhete.updateMany({
      where: whereClause,
      data: {
        status: BilheteStatus.PAGO,
        paidAt: now,
      },
    });

    const affectedTickets = await prisma.bilhete.findMany({
      where: whereClause,
      select: { id: true, number: true, displayName: true },
    });

    await logAudit({
      tenantId: bilhete.rifa.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.APROVACAO_COMPROVANTE,
      entity: 'Bilhete',
      entityId: bilhete.purchaseGroupId || bilhete.id,
      details: {
        totalTickets: affectedTickets.length,
        isGroupAction,
        purchaseGroupId: bilhete.purchaseGroupId,
        cities: affectedTickets.map((t) => t.displayName),
        buyerName: bilhete.buyerName,
        buyerPhone: bilhete.buyerPhone,
      },
    });

    return NextResponse.json({
      success: true,
      message: `${affectedTickets.length} cidade(s) aprovada(s) com sucesso!`,
      affectedCount: affectedTickets.length,
    });
  }

  if (action === 'REJEITAR') {
    const affectedTickets = await prisma.bilhete.findMany({
      where: whereClause,
      select: { id: true, number: true, displayName: true },
    });

    await prisma.bilhete.updateMany({
      where: whereClause,
      data: {
        status: BilheteStatus.DISPONIVEL,
        buyerName: null,
        buyerPhone: null,
        buyerEmail: null,
        purchaseGroupId: null,
        totalPaid: null,
        receiptImage: null,
        receiptUrl: null,
        receiptMimeType: null,
        receiptFileName: null,
        reservedAt: null,
        paidAt: null,
      },
    });

    await logAudit({
      tenantId: bilhete.rifa.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.REJEICAO_COMPROVANTE,
      entity: 'Bilhete',
      entityId: bilhete.purchaseGroupId || bilhete.id,
      details: {
        totalTickets: affectedTickets.length,
        isGroupAction,
        purchaseGroupId: bilhete.purchaseGroupId,
        cities: affectedTickets.map((t) => t.displayName),
        previousBuyer: bilhete.buyerName,
        reason: reason || 'Comprovante não aceito ou inválido',
      },
    });

    return NextResponse.json({
      success: true,
      message: `${affectedTickets.length} cidade(s) liberada(s) após rejeição do comprovante.`,
      affectedCount: affectedTickets.length,
    });
  }

  return NextResponse.json({ error: 'Ação inválida' }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || (session.role !== UserRole.ADMIN && session.role !== UserRole.SUPERADMIN)) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { id } = params;

  // 1. Verificação de dependência (Regra do Usuário)
  const dependencyCheck = await canDeleteEntity('Bilhete', id);
  if (!dependencyCheck.canDelete) {
    return NextResponse.json({ error: dependencyCheck.reason }, { status: 400 });
  }

  // 2. Exclusão Lógica Obrigatória
  const deleted = await prisma.bilhete.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
    include: { rifa: true },
  });

  await logAudit({
    tenantId: deleted.rifa.tenantId,
    userId: session.id,
    userName: session.name,
    userEmail: session.email,
    action: AuditAction.EXCLUSAO_LOGICA,
    entity: 'Bilhete',
    entityId: deleted.id,
    details: {
      number: deleted.number,
      cityName: deleted.displayName,
      message: 'Bilhete excluído logicamente',
    },
  });

  return NextResponse.json({ success: true, message: 'Bilhete excluído com sucesso (exclusão lógica).' });
}
