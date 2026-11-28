import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BilheteStatus, UserRole } from '@/lib/types/enums';

const PAGE_SIZE = 30; // Regra obrigatória: 30 registros por página

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== UserRole.ADMIN && session.role !== UserRole.SUPERADMIN)) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const status = searchParams.get('status') as BilheteStatus | null;
  const search = searchParams.get('search')?.trim() || '';
  const rifaIdParam = searchParams.get('rifaId');

  const where: Record<string, unknown> = {
    isDeleted: false,
  };

  // Se especificado rifaId ou buscar a ativa
  if (rifaIdParam) {
    where.rifaId = rifaIdParam;
  } else {
    const activeRifa = await prisma.rifa.findFirst({
      where: {
        status: 'ATIVA',
        isDeleted: false,
        ...(session.tenantId && session.role !== UserRole.SUPERADMIN ? { tenantId: session.tenantId } : {}),
      },
    });
    if (activeRifa) {
      where.rifaId = activeRifa.id;
    } else if (session.tenantId && session.role !== UserRole.SUPERADMIN) {
      where.rifa = { tenantId: session.tenantId };
    }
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

  const statsWhere: any = { isDeleted: false };
  if (where.rifaId) {
    statsWhere.rifaId = where.rifaId;
  } else if (session.tenantId && session.role !== UserRole.SUPERADMIN) {
    statsWhere.rifa = { tenantId: session.tenantId };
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
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalPages,
      totalItems,
    },
    counts,
  });
}
