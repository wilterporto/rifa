import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const groupId = params.id;
    if (!groupId) {
      return NextResponse.json({ error: 'ID do grupo de compra é obrigatório' }, { status: 400 });
    }

    // Busca bilhetes pertencentes ao grupo de compra
    const bilhetes = await prisma.bilhete.findMany({
      where: {
        purchaseGroupId: groupId,
        isDeleted: false,
      },
      include: {
        rifa: {
          select: {
            id: true,
            title: true,
            description: true,
            price: true,
            totalNumbers: true,
            ticketType: true,
            pixKey: true,
            pixType: true,
            pixName: true,
            pixCity: true,
          },
        },
      },
      orderBy: { number: 'asc' },
    });

    if (bilhetes.length === 0) {
      return NextResponse.json({ error: 'Comprovante não encontrado' }, { status: 404 });
    }

    const first = bilhetes[0];
    const rifa = first.rifa;

    // Gerar Hash SHA-256 de Autenticidade e Transparência
    const rawDataToHash = `${groupId}|${first.buyerName}|${first.buyerPhone}|${first.reservedAt?.toISOString()}|${bilhetes.map((b) => b.number).join(',')}`;
    const authenticityHash = crypto.createHash('sha256').update(rawDataToHash).digest('hex');

    return NextResponse.json({
      success: true,
      receipt: {
        purchaseGroupId: groupId,
        protocol: `GRP-${groupId.substring(0, 8).toUpperCase()}`,
        rifaTitle: rifa.title,
        rifaDescription: rifa.description,
        ticketPrice: rifa.price,
        ticketType: rifa.ticketType,
        reservedAt: first.reservedAt,
        status: first.status,
        buyerName: first.buyerName,
        buyerPhone: first.buyerPhone,
        buyerEmail: first.buyerEmail,
        wantEmailReceipt: first.wantEmailReceipt,
        receiptEmailSent: first.receiptEmailSent,
        totalTickets: bilhetes.length,
        totalPaid: first.totalPaid || bilhetes.length * rifa.price,
        tickets: bilhetes.map((b) => ({
          id: b.id,
          number: b.number,
          displayName: b.displayName,
          status: b.status,
        })),
        receiptUrl: first.receiptUrl || `/api/images/bilhete/${first.id}`,
        receiptFileName: first.receiptFileName,
        pix: {
          key: rifa.pixKey,
          type: rifa.pixType,
          name: rifa.pixName,
          city: rifa.pixCity,
        },
        authenticityHash,
      },
    });
  } catch (error) {
    console.error('Erro ao buscar comprovante do participante:', error);
    return NextResponse.json({ error: 'Erro ao gerar comprovante' }, { status: 500 });
  }
}
