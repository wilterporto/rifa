import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, validateImageUpload, sanitizeString } from '@/lib/security';
import { logAudit } from '@/lib/audit';
import { sendReceiptEmail } from '@/lib/email';
import { AuditAction, BilheteStatus } from '@/lib/types/enums';

export const dynamic = 'force-dynamic';

const reserveSchema = z.object({
  bilheteIds: z.array(z.string().min(1)).min(1, 'Selecione ao menos um nome de cidade').optional(),
  bilheteId: z.string().min(1).optional(), // Compatibilidade com seleção individual
  buyerName: z.string().min(3, 'Nome do comprador é obrigatório (mínimo 3 caracteres)'),
  buyerPhone: z.string().min(10, 'Telefone/WhatsApp é obrigatório com DDD'),
  buyerEmail: z.string().email('E-mail em formato inválido').optional().or(z.literal('')),
  wantEmailReceipt: z.boolean().optional().default(false),
  receiptBase64: z.string().min(1, 'A imagem do comprovante de pagamento é estritamente obrigatória'),
  receiptFileName: z.string().min(1, 'Nome do arquivo é obrigatório'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'desconhecido';

    // Rate Limiting para evitar spam
    const { allowed } = checkRateLimit(`reserve_${ip}`, 10, 60 * 1000);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Muitas tentativas de reserva. Aguarde um momento antes de tentar novamente.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const result = reserveSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || 'Dados inválidos' },
        { status: 400 }
      );
    }

    const {
      bilheteIds: rawBilheteIds,
      bilheteId,
      buyerName,
      buyerPhone,
      buyerEmail,
      wantEmailReceipt,
      receiptBase64,
      receiptFileName,
    } = result.data;

    // Se o participante solicitou recibo por e-mail, o e-mail torna-se estritamente obrigatório
    if (wantEmailReceipt && (!buyerEmail || !buyerEmail.trim())) {
      return NextResponse.json(
        { error: 'O e-mail é obrigatório para envio do recibo digital por e-mail.' },
        { status: 400 }
      );
    }

    // Unifica a lista de IDs de bilhetes selecionados
    const targetIds: string[] = rawBilheteIds && rawBilheteIds.length > 0
      ? rawBilheteIds
      : bilheteId
        ? [bilheteId]
        : [];

    if (targetIds.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum bilhete selecionado para compra.' },
        { status: 400 }
      );
    }

    // 1. Validar estrutura do Base64 do comprovante (Imagem ou PDF)
    const base64Parts = receiptBase64.match(/^data:([a-zA-Z0-9\/\-+]+);base64,(.+)$/);
    if (!base64Parts) {
      return NextResponse.json(
        { error: 'Formato de arquivo inválido. Envie um comprovante válido nos formatos JPG, PNG, WEBP ou PDF.' },
        { status: 400 }
      );
    }

    const mimeType = base64Parts[1];
    const base64Data = base64Parts[2];
    const buffer = Buffer.from(base64Data, 'base64');

    // 2. Validação rigorosa de arquivo (MIME, extensão, tamanho máx 5MB, random UUID)
    const validation = validateImageUpload(receiptFileName, mimeType, buffer.length);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // 3. Buscar todos os bilhetes selecionados no banco
    const bilhetes = await prisma.bilhete.findMany({
      where: {
        id: { in: targetIds },
        isDeleted: false,
      },
      include: {
        rifa: {
          include: {
            tenant: true,
          },
        },
      },
    });

    if (bilhetes.length !== targetIds.length) {
      return NextResponse.json(
        { error: 'Um ou mais bilhetes selecionados não foram encontrados.' },
        { status: 404 }
      );
    }

    // Se o tenant da rifa estiver suspenso ou inativo, bloqueia a reserva de bilhetes
    const tenantOwner = bilhetes[0]?.rifa?.tenant;
    if (tenantOwner) {
      if (tenantOwner.isDeleted || tenantOwner.status === 'INATIVO') {
        return NextResponse.json(
          { error: 'Não é possível realizar reservas: as atividades desta organização estão inativas.' },
          { status: 403 }
        );
      }
      if (tenantOwner.status === 'SUSPENSO') {
        return NextResponse.json(
          { error: 'Não é possível realizar reservas: as rifas desta organização estão temporariamente suspensas pela administração.' },
          { status: 403 }
        );
      }
    }

    // 4. Verificar se TODOS estão DISPONÍVEIS
    const unavailable = bilhetes.filter((b) => b.status !== BilheteStatus.DISPONIVEL);
    if (unavailable.length > 0) {
      const names = unavailable.map((b) => `"${b.displayName}"`).join(', ');
      return NextResponse.json(
        {
          error: `As seguintes cidades já foram marcadas por outra pessoa: ${names}. Por favor, desmarque-as e escolha cidades disponíveis.`,
        },
        { status: 400 }
      );
    }

    // 5. Associar todos os nomes ao MESMO cadastro e MESMO comprovante (Purchase Group)
    const purchaseGroupId = crypto.randomUUID();
    const cleanBuyerName = sanitizeString(buyerName);
    const cleanBuyerPhone = sanitizeString(buyerPhone);
    const cleanBuyerEmail = buyerEmail ? sanitizeString(buyerEmail) : null;
    const ticketPrice = bilhetes[0]?.rifa.price || 20.00;
    const totalAmount = bilhetes.length * ticketPrice;
    const now = new Date();

    // Atualização em massa associando todos os nomes ao mesmo comprovante
    await prisma.bilhete.updateMany({
      where: { id: { in: targetIds } },
      data: {
        status: BilheteStatus.RESERVADO,
        buyerName: cleanBuyerName,
        buyerPhone: cleanBuyerPhone,
        buyerEmail: cleanBuyerEmail,
        wantEmailReceipt: Boolean(wantEmailReceipt),
        purchaseGroupId,
        totalPaid: totalAmount,
        receiptImage: buffer, // Imagem em formato binário bytea no PostgreSQL
        receiptUrl: receiptBase64, // Base64 data URI no PostgreSQL
        receiptMimeType: mimeType,
        receiptFileName: validation.safeFileName,
        reservedAt: now,
      },
    });

    // 6. Envio do Recibo por E-mail (se solicitado pelo comprador)
    const tenant = bilhetes[0]?.rifa?.tenant;
    let emailResult: { attempted: boolean; sent: boolean; message?: string; error?: string } = {
      attempted: false,
      sent: false,
      message: '',
    };

    if (wantEmailReceipt && cleanBuyerEmail && tenant) {
      const hostUrl = req.nextUrl?.origin || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const receiptDownloadUrl = `${hostUrl}/recibo/${purchaseGroupId}`;

      emailResult = await sendReceiptEmail({
        tenantId: tenant.id,
        smtpConfig: tenant.smtpHost
          ? {
            host: tenant.smtpHost,
            port: tenant.smtpPort || 587,
            user: tenant.smtpUser,
            pass: tenant.smtpPass,
            from: tenant.smtpFrom || `${tenant.name} <no-reply@rifa.com>`,
            secure: tenant.smtpSecure,
          }
          : null,
        to: cleanBuyerEmail,
        buyerName: cleanBuyerName,
        buyerPhone: cleanBuyerPhone,
        totalTickets: bilhetes.length,
        totalAmount,
        ticketNames: bilhetes.map((b) => b.displayName),
        purchaseGroupId,
        rifaTitle: bilhetes[0].rifa.title,
        reservedAt: now,
        receiptUrl: receiptDownloadUrl,
        pixKey: bilhetes[0].rifa.pixKey,
        pixName: bilhetes[0].rifa.pixName,
      });

      if (emailResult.attempted) {
        await prisma.bilhete.updateMany({
          where: { purchaseGroupId },
          data: {
            receiptEmailSent: emailResult.sent,
            receiptEmailError: emailResult.error || null,
          },
        });
      }
    }

    // 7. Registrar no Módulo de Auditoria
    await logAudit({
      tenantId: bilhetes[0].rifa.tenantId,
      action: AuditAction.UPLOAD_COMPROVANTE,
      entity: 'Bilhete',
      entityId: purchaseGroupId,
      ipAddress: ip,
      userAgent,
      details: {
        purchaseGroupId,
        totalTickets: bilhetes.length,
        totalAmount,
        cities: bilhetes.map((b) => b.displayName),
        buyerName: cleanBuyerName,
        buyerPhone: cleanBuyerPhone,
        buyerEmail: cleanBuyerEmail,
        wantEmailReceipt: Boolean(wantEmailReceipt),
        emailSent: emailResult.sent,
        safeFileName: validation.safeFileName,
        fileSizeKb: Math.round(buffer.length / 1024),
        storage: 'DATABASE_POSTGRESQL',
      },
    });

    const protocol = `GRP-${purchaseGroupId.substring(0, 8).toUpperCase()}`;

    return NextResponse.json({
      success: true,
      message: `${bilhetes.length} cidade(s) reservada(s) com sucesso com 1 único comprovante anexado!`,
      totalAmount,
      totalTickets: bilhetes.length,
      purchaseGroupId,
      protocol,
      receiptUrl: `/recibo/${purchaseGroupId}`,
      emailReceipt: {
        requested: Boolean(wantEmailReceipt),
        sent: emailResult.sent,
        message: emailResult.message,
      },
      bilhetes: bilhetes.map((b) => ({
        id: b.id,
        number: b.number,
        displayName: b.displayName,
        status: BilheteStatus.RESERVADO,
      })),
    });
  } catch (error) {
    console.error('Erro ao reservar bilhetes com comprovante compartilhado:', error);
    return NextResponse.json(
      { error: 'Erro interno ao processar a reserva e o comprovante' },
      { status: 500 }
    );
  }
}
