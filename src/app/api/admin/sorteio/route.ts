import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSession, verifyTenantStatus } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole } from '@/lib/types/enums';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode ter acesso direto aos sorteios de rifas de tenants
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à realização de sorteios. Os sorteios devem ser conduzidos exclusivamente pelo administrador da organização responsável.' },
      { status: 403 }
    );
  }

  if (session.role !== UserRole.ADMIN || !session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito exclusivamente ao administrador da organização/tenant.' },
      { status: 403 }
    );
  }

  // Se o tenant estiver suspenso ou inativo, bloqueia a realização de sorteios
  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action, prizeId, mode, rifaId } = body; // action: 'DRAW_ONE' | 'DRAW_ALL' | 'RESET'
    const allowedStatuses = mode === 'ALL_RESERVED' ? ['RESERVADO', 'PAGO'] : ['PAGO'];

    // 1. AÇÃO: REINICIAR SORTEIO
    if (action === 'RESET') {
      const targetPrizeId = prizeId;
      if (targetPrizeId) {
        // Reiniciar um único prêmio
        const prize = await prisma.prize.findUnique({
          where: { id: targetPrizeId },
          include: { rifa: true },
        });
        if (!prize) return NextResponse.json({ error: 'Prêmio não encontrado' }, { status: 404 });
        if (prize.rifa.tenantId !== session.tenantId) {
          return NextResponse.json({ error: 'Acesso restrito à sua própria organização.' }, { status: 403 });
        }

        await prisma.prize.update({
          where: { id: targetPrizeId },
          data: { winnerTicketId: null, drawnAt: null },
        });

        await logAudit({
          tenantId: prize.rifa.tenantId,
          userId: session.id,
          userName: session.name,
          userEmail: session.email,
          action: AuditAction.SORTEIO_PREMIO,
          entity: 'Prize',
          entityId: prize.id,
          details: { message: `Sorteio do ${prize.position}º prêmio foi reiniciado.` },
        });

        return NextResponse.json({ success: true, message: `Sorteio do ${prize.position}º prêmio reiniciado.` });
      } else {
        // Reiniciar todos os prêmios da rifa selecionada
        const rifa = await prisma.rifa.findFirst({
          where: {
            ...(rifaId ? { id: rifaId } : { status: 'ATIVA' }),
            tenantId: session.tenantId,
            isDeleted: false,
          },
        });
        if (!rifa) return NextResponse.json({ error: 'Rifa não encontrada' }, { status: 404 });

        await prisma.prize.updateMany({
          where: { rifaId: rifa.id },
          data: { winnerTicketId: null, drawnAt: null },
        });

        await logAudit({
          tenantId: rifa.tenantId,
          userId: session.id,
          userName: session.name,
          userEmail: session.email,
          action: AuditAction.SORTEIO_PREMIO,
          entity: 'Rifa',
          entityId: rifa.id,
          details: { message: 'Todos os 4 sorteios foram reiniciados pelo administrador.' },
        });

        return NextResponse.json({ success: true, message: 'Todos os 4 prêmios foram reiniciados.' });
      }
    }

    // 2. AÇÃO: SORTEAR TODOS OS 4 PRÊMIOS DE UMA VEZ COM 4 NOMES CONTEMPLADOS DISTINTOS
    if (action === 'DRAW_ALL') {
      const rifa = await prisma.rifa.findFirst({
        where: {
          ...(rifaId ? { id: rifaId } : { status: 'ATIVA' }),
          tenantId: session.tenantId,
          isDeleted: false,
        },
        include: {
          prizes: { where: { isDeleted: false }, orderBy: { position: 'asc' } },
        },
      });

      if (!rifa) return NextResponse.json({ error: 'Rifa não encontrada' }, { status: 404 });

      // Validação obrigatória do percentual mínimo de vendas para realização do sorteio
      const paidTicketsCount = await prisma.bilhete.count({
        where: {
          rifaId: rifa.id,
          status: 'PAGO',
          isDeleted: false,
        },
      });
      const currentSalesPercent = Math.round((paidTicketsCount / (rifa.totalNumbers || 1)) * 100);
      if (rifa.minSalesPercent > 0 && currentSalesPercent < rifa.minSalesPercent) {
        return NextResponse.json(
          {
            error: `O sorteio não pode ser realizado. A meta mínima de vendas definida para esta rifa é de ${rifa.minSalesPercent}%, mas o percentual atual é de apenas ${currentSalesPercent}% (${paidTicketsCount} de ${rifa.totalNumbers} bilhetes pagos).`,
            minSalesPercent: rifa.minSalesPercent,
            currentSalesPercent,
            paidTicketsCount,
            totalNumbers: rifa.totalNumbers,
          },
          { status: 400 }
        );
      }

      // Buscar todos os bilhetes elegíveis
      const allEligible = await prisma.bilhete.findMany({
        where: {
          rifaId: rifa.id,
          status: { in: allowedStatuses },
          isDeleted: false,
        },
      });

      if (allEligible.length < rifa.prizes.length) {
        return NextResponse.json(
          {
            error: `São necessários pelo menos ${rifa.prizes.length} bilhetes pagos para contemplar os ${rifa.prizes.length} prêmios com nomes distintos. No momento há ${allEligible.length} bilhetes disponíveis.`,
          },
          { status: 400 }
        );
      }

      // Embaralhamento criptográfico (Fisher-Yates com crypto.randomInt)
      const shuffled = [...allEligible];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      // Atribui 4 nomes distintos para os 4 prêmios
      const results = [];
      for (let i = 0; i < rifa.prizes.length; i++) {
        const p = rifa.prizes[i];
        const winner = shuffled[i];

        const updated = await prisma.prize.update({
          where: { id: p.id },
          data: {
            winnerTicketId: winner.id,
            drawnAt: new Date(),
          },
        });

        results.push({
          position: p.position,
          prizeTitle: p.title,
          winnerNumber: winner.number,
          winnerCity: winner.displayName,
          buyerName: winner.buyerName,
          buyerPhone: winner.buyerPhone,
        });

        await logAudit({
          tenantId: rifa.tenantId,
          userId: session.id,
          userName: session.name,
          userEmail: session.email,
          action: AuditAction.SORTEIO_PREMIO,
          entity: 'Prize',
          entityId: p.id,
          details: {
            message: `Sorteio em lote: ${p.position}º Prêmio contemplado`,
            winnerTicketId: winner.id,
            winnerCity: winner.displayName,
            buyerName: winner.buyerName,
          },
        });
      }

      return NextResponse.json({
        success: true,
        message: 'Os 4 prêmios foram sorteados com sucesso contemplando 4 nomes distintos!',
        results,
      });
    }

    // 3. AÇÃO: SORTEAR 1 PRÊMIO ESPECÍFICO (GARANTINDO QUE NÃO REPETE NOMES JÁ CONTEMPLADOS)
    const targetPrizeId = prizeId;
    if (!targetPrizeId) {
      return NextResponse.json({ error: 'ID do prêmio é obrigatório para sorteio individual' }, { status: 400 });
    }

    const prize = await prisma.prize.findUnique({
      where: { id: targetPrizeId },
      include: { rifa: true },
    });

    if (!prize) {
      return NextResponse.json({ error: 'Prêmio não encontrado' }, { status: 404 });
    }

    if (prize.rifa.tenantId !== session.tenantId) {
      return NextResponse.json({ error: 'Acesso restrito à sua própria organização.' }, { status: 403 });
    }

    if (prize.winnerTicketId) {
      return NextResponse.json(
        { error: 'Este prêmio já foi sorteado! Para sortear novamente, reinicie este sorteio.' },
        { status: 400 }
      );
    }

    // Validação obrigatória do percentual mínimo de vendas para realização do sorteio
    const paidTicketsCount = await prisma.bilhete.count({
      where: {
        rifaId: prize.rifa.id,
        status: 'PAGO',
        isDeleted: false,
      },
    });
    const currentSalesPercent = Math.round((paidTicketsCount / (prize.rifa.totalNumbers || 1)) * 100);
    if (prize.rifa.minSalesPercent > 0 && currentSalesPercent < prize.rifa.minSalesPercent) {
      return NextResponse.json(
        {
          error: `O sorteio deste prêmio não pode ser realizado. A meta mínima de vendas definida para a rifa é de ${prize.rifa.minSalesPercent}%, mas o percentual atual é de apenas ${currentSalesPercent}% (${paidTicketsCount} de ${prize.rifa.totalNumbers} bilhetes pagos).`,
          minSalesPercent: prize.rifa.minSalesPercent,
          currentSalesPercent,
          paidTicketsCount,
          totalNumbers: prize.rifa.totalNumbers,
        },
        { status: 400 }
      );
    }

    // Obter IDs dos bilhetes que JÁ foram contemplados em qualquer um dos outros prêmios da rifa
    const alreadyWonTickets = await prisma.prize.findMany({
      where: {
        rifaId: prize.rifaId,
        winnerTicketId: { not: null },
        id: { not: prize.id },
      },
      select: { winnerTicketId: true },
    });

    const alreadyWonIds = alreadyWonTickets
      .map((p) => p.winnerTicketId)
      .filter((id): id is string => Boolean(id));

    // Buscar bilhetes elegíveis EXCLUINDO os nomes que já foram contemplados em outros prêmios
    const eligibleTickets = await prisma.bilhete.findMany({
      where: {
        rifaId: prize.rifaId,
        status: { in: allowedStatuses },
        id: { notIn: alreadyWonIds }, // REGRA: Garante 4 nomes contemplados distintos
        isDeleted: false,
      },
    });

    if (eligibleTickets.length === 0) {
      return NextResponse.json(
        {
          error:
            mode === 'ALL_RESERVED'
              ? 'Não há bilhetes disponíveis que ainda não tenham sido contemplados nos outros prêmios.'
              : 'Não há bilhetes pagos restantes disponíveis para contemplação. Verifique se todos os compradores já foram contemplados.',
        },
        { status: 400 }
      );
    }

    // Sorteio criptograficamente seguro com crypto.randomInt
    const winnerIndex = crypto.randomInt(0, eligibleTickets.length);
    const winningTicket = eligibleTickets[winnerIndex];

    // Atualizar o prêmio com o ganhador contemplado
    const updatedPrize = await prisma.prize.update({
      where: { id: prize.id },
      data: {
        winnerTicketId: winningTicket.id,
        drawnAt: new Date(),
      },
    });

    // Registrar no histórico de auditoria
    await logAudit({
      tenantId: prize.rifa.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.SORTEIO_PREMIO,
      entity: 'Prize',
      entityId: prize.id,
      details: {
        prizePosition: prize.position,
        prizeTitle: prize.title,
        winnerTicketId: winningTicket.id,
        winnerNumber: winningTicket.number,
        winnerCity: winningTicket.displayName,
        winnerBuyerName: winningTicket.buyerName,
        totalEligibleParticipants: eligibleTickets.length,
        alreadyWonExclusionCount: alreadyWonIds.length,
        drawTimestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      prize: updatedPrize,
      winner: {
        id: winningTicket.id,
        number: winningTicket.number,
        displayName: winningTicket.displayName,
        buyerName: winningTicket.buyerName,
        buyerPhone: winningTicket.buyerPhone,
        status: winningTicket.status,
      },
    });
  } catch (error) {
    console.error('Erro ao realizar sorteio:', error);
    return NextResponse.json({ error: 'Erro ao processar o sorteio' }, { status: 500 });
  }
}
