const { PrismaClient } = require('@prisma/client');

const prodUrl = process.env.CLOUD_DATABASE_URL || 'postgresql://neondb_owner:npg_nlfHTsa53LMd@ep-broad-snow-bdbg7b0i-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function syncProductionSchema() {
  console.log('=====================================================');
  console.log('SINCRONIZANDO SCHEMA DO BANCO DE PRODUÇÃO (NEONDB)');
  console.log('=====================================================');

  const prismaProd = new PrismaClient({
    datasources: {
      db: {
        url: prodUrl,
      },
    },
  });

  try {
    // 1. Adicionar a coluna status na tabela Tenant em produção se não existir
    console.log('\n[1/4] Executando script SQL de alteração no NeonDB...');
    await prismaProd.$executeRawUnsafe(`
      ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ATIVO';
    `);
    console.log('✓ Coluna "status" adicionada com sucesso na tabela "Tenant" (DEFAULT "ATIVO").');

    // 2. Garantir que todos os registros existentes tenham status = 'ATIVO'
    const updatedCount = await prismaProd.$executeRawUnsafe(`
      UPDATE "Tenant" SET "status" = 'ATIVO' WHERE "status" IS NULL OR "status" = '';
    `);
    console.log(`✓ Registros existentes atualizados para "ATIVO" (${updatedCount} afetados).`);

    // 3. Verificar todas as colunas da tabela Tenant no NeonDB
    console.log('\n[2/4] Verificando estrutura atualizada da tabela Tenant...');
    const cols = await prismaProd.$queryRawUnsafe(`
      SELECT column_name, data_type, column_default, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Tenant'
      ORDER BY ordinal_position;
    `);
    console.table(cols);

    const hasStatus = cols.some(c => c.column_name === 'status');
    if (!hasStatus) {
      throw new Error('Falha crítica: A coluna status ainda não está presente na tabela Tenant!');
    }
    console.log('✓ Confirmação: Coluna "status" existe e está ativa no NeonDB.');

    // 4. Testar queries de findUnique e findFirst no Tenant com o PrismaClient
    console.log('\n[3/4] Testando chamadas Prisma (findFirst e findUnique) no banco de produção...');
    const firstTenant = await prismaProd.tenant.findFirst({
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
      },
    });
    console.log('✓ findFirst() retornou com sucesso:', firstTenant);

    if (firstTenant) {
      const byUnique = await prismaProd.tenant.findUnique({
        where: { slug: firstTenant.slug },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
        },
      });
      console.log('✓ findUnique({ where: { slug } }) retornou com sucesso:', byUnique);
    }

    // 5. Testar consulta por slug de rifa e tabelas relacionadas
    console.log('\n[4/4] Verificando integridade das outras tabelas no NeonDB...');
    const tenantsCount = await prismaProd.tenant.count();
    const usersCount = await prismaProd.user.count();
    const rifasCount = await prismaProd.rifa.count();
    const bilhetesCount = await prismaProd.bilhete.count();
    const prizesCount = await prismaProd.prize.count();
    const auditLogsCount = await prismaProd.auditLog.count();

    console.log(`✓ Totais no NeonDB:
      - Tenants: ${tenantsCount}
      - Users: ${usersCount}
      - Rifas: ${rifasCount}
      - Bilhetes: ${bilhetesCount}
      - Prêmios: ${prizesCount}
      - AuditLogs: ${auditLogsCount}
    `);

    console.log('=====================================================');
    console.log('SINCRONIZAÇÃO DE PRODUÇÃO CONCLUÍDA COM TOTAL SUCESSO!');
    console.log('=====================================================');

  } catch (error) {
    console.error('Erro durante a sincronização:', error);
    process.exit(1);
  } finally {
    await prismaProd.$disconnect();
  }
}

syncProductionSchema();
