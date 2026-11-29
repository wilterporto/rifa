import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug');

    // Busca por slug compartilhado exclusivo ou busca a rifa ativa principal
    const whereClause: any = {
      isDeleted: false,
    };

    if (slug) {
      whereClause.slug = slug;
    } else {
      whereClause.status = 'ATIVA';
    }

    const rifa = await prisma.rifa.findFirst({
      where: whereClause,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            isDeleted: true,
          },
        },
        prizes: {
          where: { isDeleted: false },
          orderBy: { position: 'asc' },
        },
        bilhetes: {
          where: { isDeleted: false },
          orderBy: { number: 'asc' },
          select: {
            id: true,
            number: true,
            cityName: true,
            stateUf: true,
            displayName: true,
            status: true,
            buyerName: true,
            reservedAt: true,
            paidAt: true,
          },
        },
      },
    });

    if (!rifa) {
      return NextResponse.json({ error: 'Nenhuma rifa ativa encontrada.' }, { status: 404 });
    }

    // Se a organização do tenant estiver suspensa ou inativa, suspende a exibição pública da rifa
    if (rifa.tenant) {
      if (rifa.tenant.isDeleted || rifa.tenant.status === 'INATIVO') {
        return NextResponse.json(
          { error: 'Esta organização encontra-se inativa. Suas rifas e sorteios estão indisponíveis.' },
          { status: 403 }
        );
      }
      if (rifa.tenant.status === 'SUSPENSO') {
        return NextResponse.json(
          { error: 'As atividades e rifas desta organização estão temporariamente suspensas pela administração da plataforma.' },
          { status: 403 }
        );
      }
    }

    // Buscar bilhetes contemplados nos 4 prêmios
    const winnerTicketIds = rifa.prizes
      .map((p) => p.winnerTicketId)
      .filter((id): id is string => Boolean(id));

    let winningTicketsMap: Record<string, any> = {};
    if (winnerTicketIds.length > 0) {
      const winningTickets = await prisma.bilhete.findMany({
        where: { id: { in: winnerTicketIds } },
        select: {
          id: true,
          number: true,
          cityName: true,
          stateUf: true,
          displayName: true,
          buyerName: true,
        },
      });

      winningTicketsMap = winningTickets.reduce((acc, t) => {
        let masked = 'Participante';
        if (t.buyerName) {
          const parts = t.buyerName.trim().split(' ');
          masked = parts.length === 1 ? parts[0].substring(0, 3) + '***' : `${parts[0]} ${parts[parts.length - 1].substring(0, 1)}***`;
        }
        acc[t.id] = {
          ...t,
          buyerName: masked,
        };
        return acc;
      }, {} as Record<string, any>);
    }

    // Mapear posição do prêmio para cada bilhete contemplado
    const ticketToPrizePositionMap: Record<string, number> = {};
    rifa.prizes.forEach((p) => {
      if (p.winnerTicketId) {
        ticketToPrizePositionMap[p.winnerTicketId] = p.position;
      }
    });

    // Mascarar nomes dos compradores para privacidade pública
    const safeBilhetes = rifa.bilhetes.map((b) => {
      let maskedBuyer = null;
      if (b.buyerName) {
        const parts = b.buyerName.trim().split(' ');
        if (parts.length === 1) {
          maskedBuyer = parts[0].substring(0, 3) + '***';
        } else {
          maskedBuyer = `${parts[0]} ${parts[parts.length - 1].substring(0, 1)}***`;
        }
      }

      return {
        ...b,
        buyerName: maskedBuyer,
        winningPrizePosition: ticketToPrizePositionMap[b.id] || null, // Se contemplado, 1, 2, 3 ou 4
      };
    });

    // Prêmios com dados dos ganhadores contemplados
    const safePrizes = rifa.prizes.map((p) => ({
      ...p,
      winnerInfo: p.winnerTicketId ? winningTicketsMap[p.winnerTicketId] || null : null,
    }));

    // Estatísticas de vendas consolidadas da rifa
    const totalCount = rifa.totalNumbers || rifa.bilhetes.length || 200;
    const paidCount = rifa.bilhetes.filter((b) => b.status === 'PAGO').length;
    const reservedCount = rifa.bilhetes.filter((b) => b.status === 'RESERVADO').length;
    const availableCount = rifa.bilhetes.filter((b) => b.status === 'DISPONIVEL').length;

    const salesPercent = totalCount > 0 ? Number(((paidCount / totalCount) * 100).toFixed(1)) : 0;
    const remainingPercent = Number(Math.max(0, 100 - salesPercent).toFixed(1));
    const remainingTickets = Math.max(0, totalCount - paidCount);

    return NextResponse.json({
      rifa: {
        id: rifa.id,
        slug: rifa.slug,
        title: rifa.title,
        description: rifa.description,
        price: rifa.price,
        totalNumbers: rifa.totalNumbers,
        ticketType: rifa.ticketType,
        namingTheme: rifa.namingTheme,
        totalPrizes: rifa.totalPrizes,
        minSalesPercent: rifa.minSalesPercent || 0,
        pixKey: rifa.pixKey,
        pixType: rifa.pixType,
        pixName: rifa.pixName,
        pixCity: rifa.pixCity,
        prizes: safePrizes,
        bilhetes: safeBilhetes,
        stats: {
          total: totalCount,
          soldTickets: paidCount,
          reservedTickets: reservedCount,
          availableTickets: availableCount,
          salesPercent,
          remainingPercent,
          remainingTickets,
        },
      },
    });
  } catch (error) {
    console.error('Erro ao buscar dados públicos da rifa:', error);
    return NextResponse.json(
      { error: 'Erro ao carregar dados da rifa' },
      { status: 500 }
    );
  }
}
