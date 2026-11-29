import { NextRequest, NextResponse } from 'next/server';
import { getSession, verifyTenantStatus } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole, RifaStatus } from '@/lib/types/enums';
import { canDeleteEntity } from '@/lib/dependency-check';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode ter acesso direto às rifas como se fosse administrador do tenant
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à gestão de rifas de tenants.' },
      { status: 403 }
    );
  }

  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  const { id } = params;
  const rifa = await prisma.rifa.findUnique({
    where: { id },
    include: {
      tenant: true,
      prizes: {
        where: { isDeleted: false },
        orderBy: { position: 'asc' },
      },
      _count: {
        select: {
          bilhetes: { where: { isDeleted: false } },
        },
      },
    },
  });

  if (!rifa || rifa.isDeleted) {
    return NextResponse.json({ error: 'Rifa não encontrada' }, { status: 404 });
  }

  // O administrador do tenant só pode acessar rifas do seu próprio tenant
  if (!session.tenantId || rifa.tenantId !== session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador desta organização.' },
      { status: 403 }
    );
  }

  // Estatísticas
  const [disponiveis, reservados, pagos] = await Promise.all([
    prisma.bilhete.count({ where: { rifaId: id, status: 'DISPONIVEL', isDeleted: false } }),
    prisma.bilhete.count({ where: { rifaId: id, status: 'RESERVADO', isDeleted: false } }),
    prisma.bilhete.count({ where: { rifaId: id, status: 'PAGO', isDeleted: false } }),
  ]);

  return NextResponse.json({
    data: {
      ...rifa,
      stats: {
        disponiveis,
        reservados,
        pagos,
        total: rifa._count.bilhetes,
      },
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode alterar rifas de tenants diretamente
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não pode alterar rifas de tenants diretamente.' },
      { status: 403 }
    );
  }

  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  const { id } = params;
  const rifa = await prisma.rifa.findUnique({ where: { id } });
  if (!rifa || rifa.isDeleted) {
    return NextResponse.json({ error: 'Rifa não encontrada' }, { status: 404 });
  }

  // O administrador do tenant só pode alterar rifas da sua própria organização
  if (session.role !== UserRole.ADMIN || !session.tenantId || rifa.tenantId !== session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador desta organização.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { status, title, description, price, minSalesPercent, pixKey, pixType, pixName, pixCity } = body;

    const dataToUpdate: any = {};
    if (title) dataToUpdate.title = title.trim();
    if (description !== undefined) dataToUpdate.description = description.trim();
    if (price && !isNaN(parseFloat(price))) dataToUpdate.price = parseFloat(price);
    if (minSalesPercent !== undefined && !isNaN(parseInt(minSalesPercent, 10))) {
      dataToUpdate.minSalesPercent = Math.max(0, Math.min(100, parseInt(minSalesPercent, 10)));
    }
    if (pixKey) dataToUpdate.pixKey = pixKey.trim();
    if (pixType) dataToUpdate.pixType = pixType.trim();
    if (pixName) dataToUpdate.pixName = pixName.trim();
    if (pixCity) dataToUpdate.pixCity = pixCity.trim();

    if (status && Object.values(RifaStatus).includes(status)) {
      dataToUpdate.status = status;

      // Se ativar esta rifa, desativa outras ativas do mesmo tenant para que ela seja a principal
      if (status === RifaStatus.ATIVA) {
        await prisma.rifa.updateMany({
          where: {
            tenantId: rifa.tenantId,
            id: { not: id },
            status: RifaStatus.ATIVA,
            isDeleted: false,
          },
          data: { status: RifaStatus.FINALIZADA },
        });
      }
    }

    const updated = await prisma.rifa.update({
      where: { id },
      data: dataToUpdate,
    });

    await logAudit({
      tenantId: rifa.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.EDICAO,
      entity: 'Rifa',
      entityId: id,
      details: { updatedFields: dataToUpdate },
    });

    return NextResponse.json({
      success: true,
      message: 'Rifa atualizada com sucesso!',
      data: updated,
    });
  } catch (err: any) {
    console.error('Erro ao atualizar rifa:', err);
    return NextResponse.json({ error: err.message || 'Erro ao atualizar rifa' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode excluir rifas de tenants diretamente
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não pode excluir rifas de tenants diretamente.' },
      { status: 403 }
    );
  }

  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  const { id } = params;
  const rifa = await prisma.rifa.findUnique({ where: { id } });
  if (!rifa || rifa.isDeleted) {
    return NextResponse.json({ error: 'Rifa não encontrada' }, { status: 404 });
  }

  // O administrador do tenant só pode excluir rifas da sua própria organização
  if (session.role !== UserRole.ADMIN || !session.tenantId || rifa.tenantId !== session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador desta organização.' },
      { status: 403 }
    );
  }

  // 1. Validação estrita de dependências: Bloqueia exclusão se houver compras ou reservas
  const check = await canDeleteEntity('Rifa', id);
  if (!check.canDelete) {
    return NextResponse.json({ error: check.reason }, { status: 400 });
  }

  // 2. Aplicação obrigatória do conceito de exclusão lógica (deletedAt)
  await prisma.rifa.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      status: RifaStatus.CANCELADA,
    },
  });

  // Também marca bilhetes como excluídos logicamente
  await prisma.bilhete.updateMany({
    where: { rifaId: id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
  });

  // 3. Auditoria da ação
  await logAudit({
    tenantId: rifa.tenantId,
    userId: session.id,
    userName: session.name,
    userEmail: session.email,
    action: AuditAction.EXCLUSAO_LOGICA,
    entity: 'Rifa',
    entityId: id,
    details: { message: `Rifa "${rifa.title}" foi excluída logicamente pelo usuário.` },
  });

  return NextResponse.json({
    success: true,
    message: 'Rifa excluída com sucesso (exclusão lógica aplicada).',
  });
}
