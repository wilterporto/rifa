import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, hashPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction } from '@/lib/types/enums';

const profileUpdateSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('E-mail inválido'),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  smtpHost: z.string().optional().nullable(),
  smtpPort: z.number().optional().nullable(),
  smtpUser: z.string().optional().nullable(),
  smtpPass: z.string().optional().nullable(),
  smtpFrom: z.string().optional().nullable(),
  smtpSecure: z.boolean().optional(),
});

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = profileUpdateSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || 'Dados inválidos' },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      currentPassword,
      newPassword,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpFrom,
      smtpSecure,
    } = result.data;

    // Verificar se o e-mail já está em uso por outro usuário
    const existing = await prisma.user.findFirst({
      where: {
        email: email.toLowerCase().trim(),
        id: { not: session.id },
        isDeleted: false,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Este e-mail já está sendo utilizado por outro usuário.' },
        { status: 400 }
      );
    }

    const updateData: { name: string; email: string; password?: string } = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
    };

    if (newPassword && newPassword.length >= 6) {
      updateData.password = await hashPassword(newPassword);
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.id },
      data: updateData,
    });

    // Se o usuário pertencer a um tenant e foram informadas configurações de SMTP
    if (session.tenantId && (smtpHost !== undefined || smtpUser !== undefined)) {
      const tenantSmtpData: any = {};
      if (smtpHost !== undefined) tenantSmtpData.smtpHost = smtpHost ? smtpHost.trim() : null;
      if (smtpPort !== undefined) tenantSmtpData.smtpPort = smtpPort ? Number(smtpPort) : 587;
      if (smtpUser !== undefined) tenantSmtpData.smtpUser = smtpUser ? smtpUser.trim() : null;
      if (smtpPass !== undefined && smtpPass && smtpPass.trim()) {
        tenantSmtpData.smtpPass = smtpPass.trim();
      }
      if (smtpFrom !== undefined) tenantSmtpData.smtpFrom = smtpFrom ? smtpFrom.trim() : null;
      if (smtpSecure !== undefined) tenantSmtpData.smtpSecure = Boolean(smtpSecure);

      await prisma.tenant.update({
        where: { id: session.tenantId },
        data: tenantSmtpData,
      });
    }

    await logAudit({
      tenantId: session.tenantId,
      userId: session.id,
      userName: updatedUser.name,
      userEmail: updatedUser.email,
      action: AuditAction.ALTERACAO_PERFIL,
      entity: 'User',
      entityId: session.id,
      details: { message: 'Perfil de usuário atualizado' },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        tenantId: updatedUser.tenantId,
      },
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return NextResponse.json(
      { error: 'Erro interno ao atualizar perfil' },
      { status: 500 }
    );
  }
}
