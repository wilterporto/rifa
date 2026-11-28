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
  const action = searchParams.get('action') || '';
  const search = searchParams.get('search')?.trim() || '';

  const where: Record<string, unknown> = {};

  if (action) {
    where.action = action;
  }

  if (search) {
    where.OR = [
      { userName: { contains: search } },
      { userEmail: { contains: search } },
      { entity: { contains: search } },
      { ipAddress: { contains: search } },
      { details: { contains: search } },
    ];
  }

  const [totalItems, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: {
        tenant: {
          select: { name: true, slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;

  return NextResponse.json({
    logs,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalPages,
      totalItems,
    },
  });
}
