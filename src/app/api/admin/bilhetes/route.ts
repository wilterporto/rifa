import { NextRequest, NextResponse } from 'next/server';
import { getSession, verifyTenantStatus } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BilheteStatus, UserRole } from '@/lib/types/enums';

const PAGE_SIZE = 30; // Regra obrigatória: 30 registros por página

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  // O Super-administrador não pode ter acesso direto aos bilhetes como se fosse administrador do tenant
  if (session.role === UserRole.SUPERADMIN) {
    return NextResponse.json(
      { error: 'O Super-Administrador não possui acesso direto à gestão de bilhetes e comprovantes de tenants.' },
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
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const status = searchParams.get('status') as BilheteStatus | null;
  const search = searchParams.get('search')?.trim() || '';
  const rifaIdParam = searchParams.get('rifaId');

  // 1. Buscar todas as rifas do tenant para o seletor
  const tenantRifas = await prisma.rifa.findMany({
    where: { tenantId: session.tenantId, isDeleted: false },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      totalNumbers: true,
      ticketType: true,
      namingTheme: true,
      price: true,
      minSalesPercent: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  let selectedRifaId = rifaIdParam;
  if (!selectedRifaId) {
    const activeRifa = tenantRifas.find((r) => r.status === 'ATIVA') || tenantRifas[0];
    selectedRifaId = activeRifa?.id || null;
  }

  const selectedRifa = tenantRifas.find((r) => r.id === selectedRifaId) || null;

  const where: Record<string, unknown> = {
    isDeleted: false,
    rifa: { tenantId: session.tenantId },
  };

  if (selectedRifaId) {
    where.rifaId = selectedRifaId;
  }

  if (status && Object.values(BilheteStatus).includes(status)) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { cityName: { contains: search } },
      { stateUf: { contains: search } },
      { displayName: { contains: search } },
      { buyerName: { contains: search } },
      { buyerPhone: { contains: search } },
    ];
  }

  const statsWhere: any = { isDeleted: false, rifa: { tenantId: session.tenantId } };
  if (where.rifaId) {
    statsWhere.rifaId = where.rifaId;
  }

  const [totalItems, items, stats] = await Promise.all([
    prisma.bilhete.count({ where }),
    prisma.bilhete.findMany({
      where,
      orderBy: { number: 'asc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.bilhete.groupBy({
      by: ['status'],
      where: statsWhere,
      _count: { status: true },
    }),
  ]);

  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;

  const counts = {
    total: 0,
    disponivel: 0,
    reservado: 0,
    pago: 0,
    cancelado: 0,
  };

  stats.forEach((s) => {
    if (s.status === 'DISPONIVEL') counts.disponivel = s._count.status;
    if (s.status === 'RESERVADO') counts.reservado = s._count.status;
    if (s.status === 'PAGO') counts.pago = s._count.status;
    if (s.status === 'CANCELADO') counts.cancelado = s._count.status;
    counts.total += s._count.status;
  });

  return NextResponse.json({
    items,
    selectedRifa,
    rifas: tenantRifas,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalPages,
      totalItems,
    },
    counts,
  });
}
