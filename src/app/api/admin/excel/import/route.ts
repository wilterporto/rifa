import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { AuditAction, UserRole } from '@/lib/types/enums';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== UserRole.ADMIN && session.role !== UserRole.SUPERADMIN)) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { items, rifaId } = body; // Array de itens { number, cityName, stateUf }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Nenhum registro encontrado para importar' }, { status: 400 });
    }

    // Buscar rifa ativa do tenant
    let targetRifaId = rifaId;
    if (!targetRifaId) {
      const activeRifa = await prisma.rifa.findFirst({
        where: session.tenantId && session.role !== UserRole.SUPERADMIN
          ? { tenantId: session.tenantId, status: 'ATIVA', isDeleted: false }
          : { status: 'ATIVA', isDeleted: false },
      });
      if (!activeRifa) {
        return NextResponse.json({ error: 'Nenhuma rifa ativa encontrada' }, { status: 404 });
      }
      targetRifaId = activeRifa.id;
    }

    // Inserção em massa otimizada (Bulk insert)
    const preparedData = items.map((item: any, idx: number) => ({
      rifaId: targetRifaId,
      number: item.number || idx + 1,
      cityName: String(item.cityName || '').trim(),
      stateUf: String(item.stateUf || '').trim().toUpperCase(),
      displayName: `${String(item.cityName || '').trim()} - ${String(item.stateUf || '').trim().toUpperCase()}`,
      status: 'DISPONIVEL',
    }));

    // Executa em chunks para inserção de alto desempenho
    const CHUNK_SIZE = 50;
    let importedCount = 0;

    for (let i = 0; i < preparedData.length; i += CHUNK_SIZE) {
      const chunk = preparedData.slice(i, i + CHUNK_SIZE);
      for (const record of chunk) {
        await prisma.bilhete.upsert({
          where: {
            rifaId_number: {
              rifaId: record.rifaId,
              number: record.number,
            },
          },
          update: {
            cityName: record.cityName,
            stateUf: record.stateUf,
            displayName: record.displayName,
          },
          create: record,
        });
        importedCount++;
      }
    }

    await logAudit({
      tenantId: session.tenantId,
      userId: session.id,
      userName: session.name,
      userEmail: session.email,
      action: AuditAction.IMPORTACAO_EXCEL,
      entity: 'Bilhete',
      details: {
        totalImported: importedCount,
        rifaId: targetRifaId,
      },
    });

    return NextResponse.json({
      success: true,
      totalImported: importedCount,
      totalExpected: items.length,
    });
  } catch (error) {
    console.error('Erro na importação em massa:', error);
    return NextResponse.json({ error: 'Erro ao processar importação' }, { status: 500 });
  }
}
