import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, getSession } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { AuditAction } from '@/lib/types/enums';

export async function POST(req: NextRequest) {
  const session = await getSession();
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const userAgent = req.headers.get('user-agent') || 'desconhecido';

  if (session) {
    await logAudit({
      tenantId: session.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.LOGOUT,
      entity: 'User',
      entityId: session.id,
      ipAddress: ip,
      userAgent,
      details: { message: 'Logout efetuado com sucesso' },
    });
  }

  const response = NextResponse.json({ success: true, message: 'Logout realizado com sucesso' });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
