import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { comparePassword, signToken, COOKIE_NAME } from '@/lib/auth';
import { checkRateLimit } from '@/lib/security';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole } from '@/lib/types/enums';

const loginSchema = z.object({
  email: z.string().email('E-mail em formato inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'desconhecido';

    // Rate Limiting para prevenir força bruta
    const { allowed } = checkRateLimit(`login_${ip}`, 5, 60 * 1000);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Muitas tentativas de login. Aguarde 1 minuto para tentar novamente.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const result = loginSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || 'Dados inválidos' },
        { status: 400 }
      );
    }

    const { email, password } = result.data;

    // Buscar usuário não excluído
    const user = await prisma.user.findFirst({
      where: {
        email: email.toLowerCase().trim(),
        isDeleted: false,
      },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Credenciais inválidas. Verifique seu e-mail e senha.' },
        { status: 401 }
      );
    }

    const passwordMatches = await comparePassword(password, user.password);
    if (!passwordMatches) {
      return NextResponse.json(
        { error: 'Credenciais inválidas. Verifique seu e-mail e senha.' },
        { status: 401 }
      );
    }

    // Se o usuário pertencer a um tenant, valida se o cadastro da organização está ativo
    if (user.role !== UserRole.SUPERADMIN && user.tenant) {
      if (user.tenant.isDeleted || user.tenant.status === 'INATIVO') {
        return NextResponse.json(
          { error: 'Acesso bloqueado: O cadastro desta organização está inativo. Entre em contato com a administração da plataforma.' },
          { status: 403 }
        );
      }
      if (user.tenant.status === 'SUSPENSO') {
        return NextResponse.json(
          { error: 'Acesso suspenso: O cadastro desta organização encontra-se temporariamente suspenso pela administração.' },
          { status: 403 }
        );
      }
    }

    // Salvar data e hora do login anterior antes de atualizar
    const previousLastLogin = user.lastLoginAt ? user.lastLoginAt.toISOString() : null;

    // Atualizar último acesso
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Assinar token JWT
    const token = await signToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
      tenantId: user.tenantId,
      lastLoginAt: previousLastLogin || new Date().toISOString(),
    });

    // Registrar Log de Auditoria
    await logAudit({
      tenantId: user.tenantId,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      action: AuditAction.LOGIN,
      entity: 'User',
      entityId: user.id,
      ipAddress: ip,
      userAgent,
      details: { message: 'Login efetuado com sucesso' },
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        lastLoginAt: previousLastLogin || new Date().toISOString(),
      },
    });

    // Configurar Cookie HTTP-only com segurança máxima
    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 dias
    });

    return response;
  } catch (error) {
    console.error('Erro no login:', error);
    return NextResponse.json(
      { error: 'Erro interno ao processar autenticação' },
      { status: 500 }
    );
  }
}
