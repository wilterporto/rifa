import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { sendRawSmtpEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@/lib/types/enums';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || (session.role !== UserRole.ADMIN && session.role !== UserRole.SUPERADMIN)) {
      return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
    }

    const body = await req.json();
    const { host, port, user, pass, from, secure, targetEmail } = body;

    if (!host || !host.trim()) {
      return NextResponse.json({ error: 'Host do servidor SMTP é obrigatório.' }, { status: 400 });
    }

    const destination = targetEmail || session.email;
    const testResult = await sendRawSmtpEmail({
      config: {
        host: host.trim(),
        port: Number(port) || 587,
        user: user ? user.trim() : null,
        pass: pass ? pass.trim() : null,
        from: from ? from.trim() : user || 'no-reply@rifa.com',
        secure: Boolean(secure),
      },
      to: destination,
      subject: 'Teste de Conexão SMTP - Sistema de Rifas',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border-radius: 10px; background: #f0fdf4; border: 1px solid #bbf7d0;">
          <h2 style="color: #15803d; margin-top: 0;">Conexão SMTP Bem-Sucedida!</h2>
          <p>Este é um e-mail de teste confirmando que as configurações do servidor SMTP da sua organização estão corretas e funcionando perfeitamente.</p>
          <p style="font-size: 12px; color: #65a30d;">Enviado para ${destination} em ${new Date().toLocaleString('pt-BR')}.</p>
        </div>
      `,
    });

    if (!testResult.success) {
      return NextResponse.json(
        { error: testResult.error || 'Falha ao testar conexão SMTP.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `E-mail de teste enviado com sucesso para ${destination}!`,
    });
  } catch (error: any) {
    console.error('Erro no teste SMTP:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar teste SMTP' },
      { status: 500 }
    );
  }
}
