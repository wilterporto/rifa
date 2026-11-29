import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole } from '@/lib/types/enums';
import { validateCpf } from '@/lib/cpf';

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
        users: {
          where: { isDeleted: false, role: UserRole.ADMIN },
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
            role: true,
            lastLoginAt: true,
          },
          take: 1,
        },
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
        admin: t.users[0] || null,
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
    const {
      name,
      slug,
      adminName,
      adminCpf,
      adminEmail,
      adminPassword,
    } = body;

    // 1. Validação dos dados do Tenant
    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'O nome da organização é obrigatório.' }, { status: 400 });
    }
    if (!slug || !slug.trim()) {
      return NextResponse.json({ error: 'O identificador único (slug) da organização é obrigatório.' }, { status: 400 });
    }

    // 2. Validação obrigatória do Administrador vinculado
    if (!adminName || !adminName.trim() || adminName.trim().length < 3) {
      return NextResponse.json(
        { error: 'O nome completo do administrador é obrigatório (mínimo de 3 caracteres).' },
        { status: 400 }
      );
    }

    const cpfValidation = validateCpf(adminCpf);
    if (!cpfValidation.valid) {
      return NextResponse.json(
        { error: `CPF inválido para o administrador: ${cpfValidation.error}` },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const cleanEmail = adminEmail ? adminEmail.trim().toLowerCase() : '';
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Informe um e-mail válido para recuperação de acesso e login do administrador.' },
        { status: 400 }
      );
    }

    if (!adminPassword || adminPassword.length < 6) {
      return NextResponse.json(
        { error: 'A senha inicial do administrador deve conter no mínimo 6 caracteres.' },
        { status: 400 }
      );
    }

    const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    // 3. Verificação de unicidade no banco
    const [existingTenant, existingEmail, existingCpf] = await Promise.all([
      prisma.tenant.findUnique({ where: { slug: cleanSlug } }),
      prisma.user.findUnique({ where: { email: cleanEmail } }),
      prisma.user.findFirst({
        where: {
          cpf: cpfValidation.cleanCpf,
          isDeleted: false,
        },
      }),
    ]);

    if (existingTenant) {
      return NextResponse.json({ error: 'Já existe uma organização com este identificador (slug).' }, { status: 400 });
    }

    if (existingEmail) {
      return NextResponse.json({ error: 'Já existe um usuário cadastrado com este e-mail no sistema.' }, { status: 400 });
    }

    if (existingCpf) {
      return NextResponse.json({ error: 'Já existe um usuário cadastrado com este CPF no sistema.' }, { status: 400 });
    }

    // 4. Criação atômica do Tenant e do Usuário Administrador vinculado
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const result = await prisma.$transaction(async (tx) => {
      // Cria o Tenant
      const newTenant = await tx.tenant.create({
        data: {
          name: name.trim(),
          slug: cleanSlug,
        },
      });

      // Cria o Administrador exclusivo do Tenant
      const newAdmin = await tx.user.create({
        data: {
          tenantId: newTenant.id,
          name: adminName.trim(),
          cpf: cpfValidation.cleanCpf,
          email: cleanEmail,
          password: hashedPassword,
          role: UserRole.ADMIN,
        },
        select: {
          id: true,
          tenantId: true,
          name: true,
          cpf: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      return { tenant: newTenant, admin: newAdmin };
    });

    // 5. Auditoria da Ação
    await logAudit({
      tenantId: result.tenant.id,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.CRIACAO,
      entity: 'Tenant',
      entityId: result.tenant.id,
      details: {
        tenantName: result.tenant.name,
        tenantSlug: result.tenant.slug,
        adminId: result.admin.id,
        adminName: result.admin.name,
        adminEmail: result.admin.email,
        adminCpf: cpfValidation.formattedCpf,
        message: 'Organização e Administrador exclusivo criados pelo Superadmin.',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Organização e Administrador cadastrados com sucesso!',
      tenant: result.tenant,
      admin: result.admin,
    });
  } catch (error: any) {
    console.error('Erro ao criar tenant e administrador:', error);
    return NextResponse.json(
      { error: error.message || 'Erro interno ao cadastrar organização e administrador' },
      { status: 500 }
    );
  }
}
