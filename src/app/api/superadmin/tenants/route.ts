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

  return NextResponse.json({
    tenants,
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
