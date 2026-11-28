import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const bilhete = await prisma.bilhete.findUnique({
      where: { id },
      select: {
        receiptImage: true,
        receiptUrl: true,
        receiptMimeType: true,
        receiptFileName: true,
      },
    });

    if (!bilhete) {
      return NextResponse.json({ error: 'Comprovante não encontrado' }, { status: 404 });
    }

    // Se temos os bytes binários armazenados diretamente no PostgreSQL:
    if (bilhete.receiptImage) {
      const mimeType = bilhete.receiptMimeType || 'image/jpeg';
      const fileName = bilhete.receiptFileName || 'comprovante.jpg';

      return new NextResponse(new Uint8Array(bilhete.receiptImage), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=43200',
        },
      });
    }

    // Se temos o Data URI persistido no PostgreSQL:
    if (bilhete.receiptUrl && bilhete.receiptUrl.startsWith('data:')) {
      const base64Data = bilhete.receiptUrl.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');
      const mimeType = bilhete.receiptMimeType || 'image/jpeg';
      const fileName = bilhete.receiptFileName || 'comprovante.jpg';

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=43200',
        },
      });
    }

    return NextResponse.json({ error: 'Nenhuma imagem cadastrada para este bilhete' }, { status: 404 });
  } catch (error) {
    console.error('Erro ao servir imagem do banco de dados:', error);
    return NextResponse.json({ error: 'Erro ao carregar imagem' }, { status: 500 });
  }
}
