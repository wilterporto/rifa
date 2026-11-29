import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { canDeleteEntity } from '@/lib/dependency-check';
import { AuditAction, UserRole, TenantStatus } from '@/lib/types/enums';
import { validateCpf } from '@/lib/cpf';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { id } = params;
  const tenant = await prisma.tenant.findUnique({
    where: { id, isDeleted: false },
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
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: 'Organização não encontrada' }, { status: 404 });
  }

  return NextResponse.json({
    tenant: {
      ...tenant,
      admin: tenant.users[0] || null,
    },
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { id } = params;

  try {
    const body = await req.json();
    const {
      name,
      slug,
      status,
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

    const validStatuses = [TenantStatus.ATIVO, TenantStatus.SUSPENSO, TenantStatus.INATIVO];
    const targetStatus = validStatuses.includes(status) ? status : TenantStatus.ATIVO;

    // 2. Validação do Administrador vinculado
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

    if (adminPassword && adminPassword.length < 6) {
      return NextResponse.json(
        { error: 'A nova senha deve conter no mínimo 6 caracteres.' },
        { status: 400 }
      );
    }

    const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    // 3. Buscar tenant atual
    const currentTenant = await prisma.tenant.findUnique({
      where: { id, isDeleted: false },
      include: {
        users: {
          where: { isDeleted: false, role: UserRole.ADMIN },
          take: 1,
        },
      },
    });

    if (!currentTenant) {
      return NextResponse.json({ error: 'Organização não encontrada.' }, { status: 404 });
    }

    const currentAdmin = currentTenant.users[0] || null;

    // 4. Verificação de unicidade (slug em outro tenant, email em outro user, cpf em outro user)
    const [existingSlug, existingEmail, existingCpf] = await Promise.all([
      prisma.tenant.findFirst({
        where: { slug: cleanSlug, id: { not: id }, isDeleted: false },
      }),
      prisma.user.findFirst({
        where: { email: cleanEmail, id: currentAdmin ? { not: currentAdmin.id } : undefined, isDeleted: false },
      }),
      prisma.user.findFirst({
        where: { cpf: cpfValidation.cleanCpf, id: currentAdmin ? { not: currentAdmin.id } : undefined, isDeleted: false },
      }),
    ]);

    if (existingSlug) {
      return NextResponse.json({ error: 'Já existe outra organização com este identificador (slug).' }, { status: 400 });
    }
    if (existingEmail) {
      return NextResponse.json({ error: 'Já existe outro usuário com este e-mail no sistema.' }, { status: 400 });
    }
    if (existingCpf) {
      return NextResponse.json({ error: 'Já existe outro usuário com este CPF no sistema.' }, { status: 400 });
    }

    // 5. Atualização atômica
    const statusChanged = currentTenant.status !== targetStatus;

    const result = await prisma.$transaction(async (tx) => {
      // Atualizar Tenant
      const updatedTenant = await tx.tenant.update({
        where: { id },
        data: {
          name: name.trim(),
          slug: cleanSlug,
          status: targetStatus,
        },
      });

      // Atualizar ou criar Administrador
      let updatedAdmin = null;
      if (currentAdmin) {
        const adminUpdateData: any = {
          name: adminName.trim(),
          cpf: cpfValidation.cleanCpf,
          email: cleanEmail,
        };
        if (adminPassword) {
          adminUpdateData.password = await bcrypt.hash(adminPassword, 10);
        }

        updatedAdmin = await tx.user.update({
          where: { id: currentAdmin.id },
          data: adminUpdateData,
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
            role: true,
          },
        });
      } else {
        const hashedPassword = await bcrypt.hash(adminPassword || 'TempPass123!', 10);
        updatedAdmin = await tx.user.create({
          data: {
            tenantId: id,
            name: adminName.trim(),
            cpf: cpfValidation.cleanCpf,
            email: cleanEmail,
            password: hashedPassword,
            role: UserRole.ADMIN,
          },
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
            role: true,
          },
        });
      }

      return { tenant: updatedTenant, admin: updatedAdmin };
    });

    // 6. Auditoria
    let auditAction = AuditAction.EDICAO;
    let auditMsg = 'Dados da organização e administrador atualizados pelo Superadmin.';
    if (statusChanged) {
      if (targetStatus === TenantStatus.SUSPENSO) {
        auditAction = AuditAction.SUSPENSAO_TENANT;
        auditMsg = `Organização "${result.tenant.name}" suspensa pelo Superadmin. Acesso do administrador e rifas suspenso.`;
      } else if (targetStatus === TenantStatus.INATIVO) {
        auditAction = AuditAction.INATIVACAO_TENANT;
        auditMsg = `Organização "${result.tenant.name}" inativada pelo Superadmin. Acesso do administrador e rifas inativado.`;
      } else if (targetStatus === TenantStatus.ATIVO) {
        auditAction = AuditAction.REATIVACAO_TENANT;
        auditMsg = `Organização "${result.tenant.name}" reativada pelo Superadmin. Acesso restabelecido.`;
      }
    }

    await logAudit({
      tenantId: result.tenant.id,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: auditAction,
      entity: 'Tenant',
      entityId: result.tenant.id,
      details: {
        name: result.tenant.name,
        slug: result.tenant.slug,
        status: result.tenant.status,
        previousStatus: currentTenant.status,
        adminName: result.admin.name,
        adminEmail: result.admin.email,
        adminCpf: cpfValidation.formattedCpf,
        message: auditMsg,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Organização atualizada com sucesso!',
      tenant: result.tenant,
      admin: result.admin,
    });
  } catch (error: any) {
    console.error('Erro ao editar tenant:', error);
    return NextResponse.json(
      { error: error.message || 'Erro interno ao atualizar organização' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { id } = params;

  try {
    const body = await req.json();
    const { status } = body;

    const validStatuses = [TenantStatus.ATIVO, TenantStatus.SUSPENSO, TenantStatus.INATIVO];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Status inválido. Escolha entre ATIVO, SUSPENSO ou INATIVO.' },
        { status: 400 }
      );
    }

    const currentTenant = await prisma.tenant.findUnique({
      where: { id, isDeleted: false },
    });

    if (!currentTenant) {
      return NextResponse.json({ error: 'Organização não encontrada.' }, { status: 404 });
    }

    const updated = await prisma.tenant.update({
      where: { id },
      data: { status },
    });

    let auditAction = AuditAction.EDICAO;
    let actionDesc = 'Status alterado';
    if (status === TenantStatus.SUSPENSO) {
      auditAction = AuditAction.SUSPENSAO_TENANT;
      actionDesc = 'Organização suspensa. Acesso do administrador e rifas bloqueado.';
    } else if (status === TenantStatus.INATIVO) {
      auditAction = AuditAction.INATIVACAO_TENANT;
      actionDesc = 'Organização inativada. Acesso do administrador e rifas bloqueado.';
    } else {
      auditAction = AuditAction.REATIVACAO_TENANT;
      actionDesc = 'Organização reativada com sucesso. Acesso restabelecido.';
    }

    await logAudit({
      tenantId: updated.id,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: auditAction,
      entity: 'Tenant',
      entityId: updated.id,
      details: {
        name: updated.name,
        slug: updated.slug,
        previousStatus: currentTenant.status,
        newStatus: updated.status,
        message: actionDesc,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Status da organização alterado para ${status}. ${actionDesc}`,
      tenant: updated,
    });
  } catch (error: any) {
    console.error('Erro ao alterar status do tenant:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao alterar status da organização' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session || session.role !== UserRole.SUPERADMIN) {
    return NextResponse.json({ error: 'Acesso restrito exclusivamente ao Superadmin' }, { status: 403 });
  }

  const { id } = params;

  // 1. Verificação de dependência (Regra do Usuário)
  const dependencyCheck = await canDeleteEntity('Tenant', id);
  if (!dependencyCheck.canDelete) {
    return NextResponse.json({
      error: `${dependencyCheck.reason} Caso deseje bloquear o acesso, utilize a opção "Suspender" ou "Inativar" o cadastro da organização.`
    }, { status: 400 });
  }

  // 2. Exclusão Lógica Obrigatória
  const deleted = await prisma.$transaction(async (tx) => {
    // Exclui logicamente os usuários vinculados se houver algum elegível
    await tx.user.updateMany({
      where: { tenantId: id, isDeleted: false },
      data: { isDeleted: true, deletedAt: new Date() },
    });

    return tx.tenant.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        status: TenantStatus.INATIVO,
      },
    });
  });

  await logAudit({
    tenantId: deleted.id,
    userId: session.id,
    userName: session.name,
    userEmail: session.email,
    action: AuditAction.EXCLUSAO_LOGICA,
    entity: 'Tenant',
    entityId: deleted.id,
    details: {
      name: deleted.name,
      slug: deleted.slug,
      message: 'Tenant excluído logicamente pelo Superadmin.',
    },
  });

  return NextResponse.json({ success: true, message: 'Organização excluída logicamente com sucesso.' });
}
