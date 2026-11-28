import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@/lib/types/enums';

const PAGE_SIZE = 30; // Paginação limitada a 30 por página

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

  const [totalItems, tenants] = await Promise.all([
    prisma.tenant.count({ where: { isDeleted: false } }),
    prisma.tenant.findMany({
      where: { isDeleted: false },
      include: {
        _count: {
          select: {
            users: { where: { isDeleted: false } },
            rifas: { where: { isDeleted: false } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;

  // Calcula estatísticas de bilhetes vendidos, % de vendas e % faltante para cada tenant
  const tenantsComMetricas = await Promise.all(
    tenants.map(async (t) => {
      const rifas = await prisma.rifa.findMany({
        where: { tenantId: t.id, isDeleted: false },
        select: { id: true, totalNumbers: true },
      });

      const rifaIds = rifas.map((r) => r.id);
      let totalTickets = 0;
      let soldTickets = 0;
      let reservedTickets = 0;
      let availableTickets = 0;

      if (rifaIds.length > 0) {
        const [totalCount, pagosCount, reservadosCount, disponiveisCount] = await Promise.all([
          prisma.bilhete.count({
            where: { rifaId: { in: rifaIds }, isDeleted: false },
          }),
          prisma.bilhete.count({
            where: { rifaId: { in: rifaIds }, status: 'PAGO', isDeleted: false },
          }),
          prisma.bilhete.count({
            where: { rifaId: { in: rifaIds }, status: 'RESERVADO', isDeleted: false },
          }),
          prisma.bilhete.count({
            where: { rifaId: { in: rifaIds }, status: 'DISPONIVEL', isDeleted: false },
          }),
        ]);

        totalTickets = totalCount;
        soldTickets = pagosCount;
        reservedTickets = reservadosCount;
        availableTickets = disponiveisCount;
      }

      const salesPercent = totalTickets > 0
        ? Number(((soldTickets / totalTickets) * 100).toFixed(1))
        : 0;
      const remainingPercent = Number(Math.max(0, 100 - salesPercent).toFixed(1));
      const remainingTickets = Math.max(0, totalTickets - soldTickets);

      return {
        ...t,
        stats: {
          totalTickets,
          soldTickets,
          reservedTickets,
          availableTickets,
          salesPercent,
          remainingPercent,
          remainingTickets,
        },
      };
    })
  );

  return NextResponse.json({
    tenants: tenantsComMetricas,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalPages,
      totalItems,
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, slug } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: 'Nome e identificador (slug) são obrigatórios' }, { status: 400 });
    }

    const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    const existing = await prisma.tenant.findUnique({
      where: { slug: cleanSlug },
    });

    if (existing) {
      return NextResponse.json({ error: 'Já existe uma organização com este identificador (slug)' }, { status: 400 });
    }

    const tenant = await prisma.tenant.create({
      data: {
        name: name.trim(),
        slug: cleanSlug,
      },
    });

    return NextResponse.json({ success: true, tenant });
  } catch (error) {
    console.error('Erro ao criar tenant:', error);
    return NextResponse.json({ error: 'Erro interno ao criar tenant' }, { status: 500 });
  }
}
