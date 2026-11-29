import { NextRequest, NextResponse } from 'next/server';
import { getSession, verifyTenantStatus } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole } from '@/lib/types/enums';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    // O Super-administrador não pode ter acesso direto aos prêmios e sorteios de tenants
    if (session.role === UserRole.SUPERADMIN) {
      return NextResponse.json(
        { error: 'O Super-Administrador não possui acesso direto aos prêmios e sorteios de tenants.' },
        { status: 403 }
      );
    }

    if (session.role !== UserRole.ADMIN || !session.tenantId) {
      return NextResponse.json(
        { error: 'Acesso restrito exclusivamente ao administrador da organização/tenant.' },
        { status: 403 }
      );
    }

    // Se o tenant estiver suspenso ou inativo, bloqueia o acesso
    const tenantCheck = await verifyTenantStatus(session.tenantId);
    if (!tenantCheck.allowed) {
      return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rifaIdParam = searchParams.get('rifaId');

    // 1. Buscar todas as rifas do tenant para o seletor da Sala de Sorteio
    const tenantRifas = await prisma.rifa.findMany({
      where: { tenantId: session.tenantId, isDeleted: false },
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        slug: true,
        status: true,
        totalNumbers: true,
        ticketType: true,
        namingTheme: true,
        minSalesPercent: true,
        totalPrizes: true,
        pixKey: true,
        pixType: true,
        pixName: true,
        pixCity: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let targetRifaId = rifaIdParam;
    if (!targetRifaId) {
      const activeRifa = tenantRifas.find((r) => r.status === 'ATIVA') || tenantRifas[0];
      targetRifaId = activeRifa?.id || null;
    } else {
      const checkRifa = tenantRifas.find((r) => r.id === targetRifaId);
      if (!checkRifa) {
        return NextResponse.json({ error: 'Rifa não encontrada ou não pertence à sua organização.' }, { status: 403 });
      }
    }

    const whereClause: any = { isDeleted: false };
    if (targetRifaId) {
      whereClause.rifaId = targetRifaId;
    }

    const prizes = await prisma.prize.findMany({
      where: whereClause,
      orderBy: { position: 'asc' },
    });

    // Se houver prêmios sorteados, busca dados do bilhete vencedor
    const winnerTicketIds = prizes
      .map((p) => p.winnerTicketId)
      .filter((id): id is string => Boolean(id));

    let winningTickets: Record<string, unknown> = {};
    if (winnerTicketIds.length > 0) {
      const tickets = await prisma.bilhete.findMany({
        where: { id: { in: winnerTicketIds } },
      });
      winningTickets = tickets.reduce((acc, t) => {
        acc[t.id] = t;
        return acc;
      }, {} as Record<string, unknown>);
    }

    const prizesWithWinners = prizes.map((p) => ({
      ...p,
      winnerTicket: p.winnerTicketId ? winningTickets[p.winnerTicketId] || null : null,
    }));

    let rifaData = null;
    if (targetRifaId) {
      const rifa = await prisma.rifa.findUnique({
        where: { id: targetRifaId },
        select: {
          id: true,
          title: true,
          description: true,
          price: true,
          slug: true,
          totalNumbers: true,
          minSalesPercent: true,
          status: true,
          pixKey: true,
          pixType: true,
          pixName: true,
          pixCity: true,
        },
      });
      if (rifa) {
        const [paidCount, reservedCount] = await Promise.all([
          prisma.bilhete.count({
            where: { rifaId: rifa.id, status: 'PAGO', isDeleted: false },
          }),
          prisma.bilhete.count({
            where: { rifaId: rifa.id, status: 'RESERVADO', isDeleted: false },
          }),
        ]);
        const salesPercent = Math.round((paidCount / (rifa.totalNumbers || 1)) * 100);
        const canDraw = salesPercent >= (rifa.minSalesPercent || 0);

        rifaData = {
          ...rifa,
          paidCount,
          reservedCount,
          salesPercent,
          canDraw,
        };
      }
    }

    return NextResponse.json({
      prizes: prizesWithWinners,
      rifa: rifaData,
      rifas: tenantRifas,
    });
  } catch (error) {
    console.error('Erro ao buscar prêmios:', error);
    return NextResponse.json({ error: 'Erro ao buscar prêmios' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  // O Super-administrador não pode alterar prêmios de rifas de tenants
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à alteração de prêmios de tenants.' },
      { status: 403 }
    );
  }

  if (session.role !== UserRole.ADMIN || !session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador da organização/tenant.' },
      { status: 403 }
    );
  }

  // Se o tenant estiver suspenso ou inativo, bloqueia a alteração
  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, title, description, value, imageUrl } = body;

    const existingPrize = await prisma.prize.findUnique({
      where: { id },
      include: { rifa: true },
    });

    if (!existingPrize || existingPrize.rifa.tenantId !== session.tenantId) {
      return NextResponse.json({ error: 'Prêmio não encontrado ou não pertence à sua organização.' }, { status: 403 });
    }

    const prize = await prisma.prize.update({
      where: { id },
      data: {
        title,
        description,
        value: value ? parseFloat(value) : null,
        imageUrl: imageUrl || null,
      },
      include: { rifa: true },
    });

    await logAudit({
      tenantId: prize.rifa.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.EDICAO,
      entity: 'Prize',
      entityId: prize.id,
      details: {
        position: prize.position,
        title: prize.title,
        value: prize.value,
      },
    });

    return NextResponse.json({ success: true, prize });
  } catch (error) {
    console.error('Erro ao atualizar prêmio:', error);
    return NextResponse.json({ error: 'Erro ao salvar prêmio' }, { status: 500 });
  }
}
