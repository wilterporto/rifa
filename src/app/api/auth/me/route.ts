import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tenantId: true,
      lastLoginAt: true,
      tenant: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          isDeleted: true,
          smtpHost: true,
          smtpPort: true,
          smtpUser: true,
          smtpFrom: true,
          smtpSecure: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  // Se o usuário pertencer a um tenant não-superadmin e o tenant estiver suspenso/inativo
  if (user.role !== 'SUPERADMIN' && user.tenant) {
    if (user.tenant.isDeleted || user.tenant.status === 'INATIVO') {
      return NextResponse.json({ user: null, error: 'Acesso bloqueado: Organização inativa.' }, { status: 403 });
    }
    if (user.tenant.status === 'SUSPENSO') {
      return NextResponse.json({ user: null, error: 'Acesso suspenso: Organização temporariamente suspensa.' }, { status: 403 });
    }
  }

  return NextResponse.json({
    user: {
      ...user,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    },
  });
}
