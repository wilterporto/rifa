import { NextRequest, NextResponse } from 'next/server';
import { getSession, verifyTenantStatus } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import {
  AuditAction,
  UserRole,
  RifaStatus,
  TicketType,
  NamingTheme,
  TICKET_QUANTITY_OPTIONS,
} from '@/lib/types/enums';
import { getThemeTicketItems } from '@/lib/catalogs';
import { generateRandomSlug } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode ter acesso direto às rifas como se fosse administrador do tenant
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à gestão de rifas de tenants. O gerenciamento é exclusivo de cada administrador de tenant.' },
      { status: 403 }
    );
  }

  if (!session.tenantId) {
    return NextResponse.json({ error: 'Usuário não possui organização vinculada.' }, { status: 403 });
  }

  // Verifica se o tenant está ativo (suspensão/inativação bloqueia acesso)
  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = 30; // Regra obrigatória: 30 itens por página
  const skip = (page - 1) * limit;

  // Restringe estritamente ao tenant do usuário administrador
  const whereClause: any = {
    isDeleted: false,
    tenantId: session.tenantId,
  };

  const [rifas, total] = await Promise.all([
    prisma.rifa.findMany({
      where: whereClause,
      include: {
        tenant: {
          select: { id: true, name: true, slug: true },
        },
        prizes: {
          where: { isDeleted: false },
          orderBy: { position: 'asc' },
          select: {
            id: true,
            position: true,
            title: true,
            description: true,
            winnerTicketId: true,
          },
        },
        _count: {
          select: {
            bilhetes: {
              where: { isDeleted: false },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.rifa.count({ where: whereClause }),
  ]);

  // Contagem de bilhetes por status para cada rifa
  const rifasComEstatisticas = await Promise.all(
    rifas.map(async (rifa) => {
      const [disponiveis, reservados, pagos] = await Promise.all([
        prisma.bilhete.count({
          where: { rifaId: rifa.id, status: 'DISPONIVEL', isDeleted: false },
        }),
        prisma.bilhete.count({
          where: { rifaId: rifa.id, status: 'RESERVADO', isDeleted: false },
        }),
        prisma.bilhete.count({
          where: { rifaId: rifa.id, status: 'PAGO', isDeleted: false },
        }),
      ]);

      const salesPercent = Number(((pagos / (rifa.totalNumbers || 1)) * 100).toFixed(1));
      const remainingPercent = Number(Math.max(0, 100 - salesPercent).toFixed(1));
      const remainingTickets = Math.max(0, (rifa.totalNumbers || 1) - pagos);
      const canDraw = salesPercent >= (rifa.minSalesPercent || 0);

      return {
        ...rifa,
        stats: {
          disponiveis,
          reservados,
          pagos,
          soldTickets: pagos,
          remainingTickets,
          total: rifa._count.bilhetes,
          salesPercent,
          remainingPercent,
          canDraw,
        },
      };
    })
  );

  return NextResponse.json({
    data: rifasComEstatisticas,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode criar rifas de tenants diretamente
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não pode criar rifas diretamente. A criação de rifas é restrita aos administradores de cada organização.' },
      { status: 403 }
    );
  }

  if (session.role !== UserRole.ADMIN || !session.tenantId) {
    return NextResponse.json(
      { error: 'Acesso restrito ao administrador do tenant.' },
      { status: 403 }
    );
  }

  // Verifica se o tenant está ativo (suspensão/inativação bloqueia acesso)
  const tenantCheck = await verifyTenantStatus(session.tenantId);
  if (!tenantCheck.allowed) {
    return NextResponse.json({ error: tenantCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      title,
      description,
      price,
      totalNumbers,
      ticketType = TicketType.NOMES,
      namingTheme = NamingTheme.CIDADES_DIFERENTES_BRASIL,
      totalPrizes = 4,
      minSalesPercent = 80,
      prizes = [],
      pixKey,
      pixType = 'ALEATORIA',
      pixName,
      pixCity,
      activateImmediately = false,
    } = body;

    // 1. Validação estrita dos campos obrigatórios
    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'O título da rifa é obrigatório.' }, { status: 400 });
    }
    if (!description || !description.trim()) {
      return NextResponse.json({ error: 'A descrição da rifa é obrigatória.' }, { status: 400 });
    }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json({ error: 'O valor do bilhete deve ser um número maior que zero.' }, { status: 400 });
    }

    const parsedQty = parseInt(totalNumbers, 10);
    if (!TICKET_QUANTITY_OPTIONS.includes(parsedQty as any)) {
      return NextResponse.json(
        { error: 'A quantidade de bilhetes deve ser 100, 200, 300, 400 ou 500.' },
        { status: 400 }
      );
    }

    if (ticketType !== TicketType.NOMES && ticketType !== TicketType.NUMEROS) {
      return NextResponse.json({ error: 'O tipo de bilhete deve ser NOMES ou NUMEROS.' }, { status: 400 });
    }

    if (ticketType === TicketType.NOMES && !Object.values(NamingTheme).includes(namingTheme as NamingTheme)) {
      return NextResponse.json({ error: 'O tema de nomes selecionado é inválido.' }, { status: 400 });
    }

    const parsedTotalPrizes = parseInt(totalPrizes, 10);
    if (isNaN(parsedTotalPrizes) || parsedTotalPrizes < 1 || parsedTotalPrizes > 10) {
      return NextResponse.json({ error: 'A quantidade de prêmios deve ser entre 1 e 10.' }, { status: 400 });
    }

    const parsedMinSalesPercent = parseInt(minSalesPercent, 10);
    if (isNaN(parsedMinSalesPercent) || parsedMinSalesPercent < 1 || parsedMinSalesPercent > 100) {
      return NextResponse.json(
        { error: 'O percentual mínimo de vendas para realização do sorteio deve ser entre 1% e 100%.' },
        { status: 400 }
      );
    }

    if (!pixKey || !pixKey.trim() || !pixName || !pixName.trim() || !pixCity || !pixCity.trim()) {
      return NextResponse.json({ error: 'Os dados do PIX (Chave, Nome e Cidade) são obrigatórios.' }, { status: 400 });
    }

    // Tenant do administrador autenticado (exclusivo do seu tenant)
    const targetTenantId = session.tenantId;

    // 2. Gerar lista dos bilhetes a partir do catálogo temático ou sequencial
    const generatedTickets = getThemeTicketItems(ticketType, namingTheme, parsedQty);

    // 3. Montar a lista de prêmios com fallback inteligente
    const finalPrizesData: { position: number; title: string; description: string; value: number | null }[] = [];
    for (let pos = 1; pos <= parsedTotalPrizes; pos++) {
      const provided = Array.isArray(prizes) ? prizes.find((p: any) => p.position === pos) : null;
      finalPrizesData.push({
        position: pos,
        title: provided?.title?.trim() || `${pos}º Prêmio da Rifa`,
        description: provided?.description?.trim() || `Contemplação oficial do ${pos}º prêmio.`,
        value: provided?.value ? parseFloat(provided.value) : null,
      });
    }

    // 4. Gerar slug aleatório exclusivo para compartilhamento da rifa
    let randomSlug = generateRandomSlug();
    let existingSlug = await prisma.rifa.findUnique({ where: { slug: randomSlug } });
    while (existingSlug) {
      randomSlug = generateRandomSlug();
      existingSlug = await prisma.rifa.findUnique({ where: { slug: randomSlug } });
    }

    // 5. Executar criação atômica no banco de dados via transação Prisma
    const novaRifa = await prisma.$transaction(async (tx) => {
      // Se solicitado ativar imediatamente, finaliza as rifas anteriormente ativas do mesmo tenant
      if (activateImmediately) {
        await tx.rifa.updateMany({
          where: { tenantId: targetTenantId, status: RifaStatus.ATIVA, isDeleted: false },
          data: { status: RifaStatus.FINALIZADA },
        });
      }

      // Criação da Rifa com o slug aleatório gerado
      const rifa = await tx.rifa.create({
        data: {
          tenantId: targetTenantId,
          slug: randomSlug,
          title: title.trim(),
          description: description.trim(),
          price: parsedPrice,
          totalNumbers: parsedQty,
          ticketType,
          namingTheme: ticketType === TicketType.NOMES ? namingTheme : null,
          totalPrizes: parsedTotalPrizes,
          minSalesPercent: parsedMinSalesPercent,
          status: activateImmediately ? RifaStatus.ATIVA : RifaStatus.ATIVA, // Primeira rifa ou ativada
          pixKey: pixKey.trim(),
          pixType,
          pixName: pixName.trim(),
          pixCity: pixCity.trim(),
        },
      });

      // Inserção em lote de todos os bilhetes
      const bilhetesCreateData = generatedTickets.map((t) => ({
        rifaId: rifa.id,
        number: t.number,
        cityName: t.cityName || '',
        stateUf: t.stateUf || '',
        displayName: t.displayName,
        status: 'DISPONIVEL',
      }));

      await tx.bilhete.createMany({
        data: bilhetesCreateData,
      });

      // Criação dos prêmios
      for (const p of finalPrizesData) {
        await tx.prize.create({
          data: {
            rifaId: rifa.id,
            position: p.position,
            title: p.title,
            description: p.description,
            value: p.value,
          },
        });
      }

      return rifa;
    });

    // 5. Registro obrigatório no módulo de auditoria
    await logAudit({
      tenantId: targetTenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.CRIACAO,
      entity: 'Rifa',
      entityId: novaRifa.id,
      details: {
        title: novaRifa.title,
        totalNumbers: novaRifa.totalNumbers,
        ticketType: novaRifa.ticketType,
        namingTheme: novaRifa.namingTheme,
        totalPrizes: novaRifa.totalPrizes,
        price: novaRifa.price,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Rifa criada com sucesso com ${novaRifa.totalNumbers} bilhetes e ${novaRifa.totalPrizes} prêmios!`,
      data: novaRifa,
    });
  } catch (err: any) {
    console.error('Erro ao criar nova rifa:', err);
    return NextResponse.json(
      { error: err.message || 'Erro interno ao processar criação da rifa.' },
      { status: 500 }
    );
  }
}
