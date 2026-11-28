import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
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

    const { searchParams } = new URL(req.url);
    const rifaIdParam = searchParams.get('rifaId');

    let targetRifaId = rifaIdParam;
    if (!targetRifaId) {
      const activeRifa = await prisma.rifa.findFirst({
        where: {
          status: 'ATIVA',
          isDeleted: false,
          ...(session.role !== UserRole.SUPERADMIN && session.tenantId
            ? { tenantId: session.tenantId }
            : {}),
        },
      });
      targetRifaId = activeRifa?.id || null;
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

    return NextResponse.json({ prizes: prizesWithWinners });
  } catch (error) {
    console.error('Erro ao buscar prêmios:', error);
    return NextResponse.json({ error: 'Erro ao buscar prêmios' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== UserRole.ADMIN && session.role !== UserRole.SUPERADMIN)) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, title, description, value, imageUrl } = body;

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
