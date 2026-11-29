const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

function generateRandomSlug() {
  const randomHex = crypto.randomBytes(4).toString('hex');
  return `rc-${randomHex}`;
}

async function syncSlugs(dbUrl, dbName) {
  console.log(`\n=== Sincronizando slugs para [${dbName}] ===`);
  const prisma = new PrismaClient(dbUrl ? {
    datasources: {
      db: { url: dbUrl }
    }
  } : undefined);

  try {
    const rifas = await prisma.rifa.findMany({
      where: { isDeleted: false },
      select: { id: true, title: true, slug: true, status: true },
    });

    console.log(`Encontradas ${rifas.length} rifas ativas/cadastradas em [${dbName}].`);

    for (const rifa of rifas) {
      if (!rifa.slug) {
        let newSlug = generateRandomSlug();
        // Garantir unicidade
        while (await prisma.rifa.findUnique({ where: { slug: newSlug } })) {
          newSlug = generateRandomSlug();
        }
        await prisma.rifa.update({
          where: { id: rifa.id },
          data: { slug: newSlug },
        });
        console.log(`✅ Rifa "${rifa.title}" (${rifa.id}) atualizada com slug: ${newSlug}`);
      } else {
        console.log(`ℹ️ Rifa "${rifa.title}" já possui slug: ${rifa.slug}`);
      }
    }
  } catch (err) {
    console.error(`❌ Erro ao sincronizar slugs em [${dbName}]:`, err.message);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const neonUrl = process.env.NEON_DATABASE_URL || 'postgresql://neondb_owner:npg_nlfHTsa53LMd@ep-broad-snow-bdbg7b0i-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

  // 1. Banco Local
  await syncSlugs(null, 'Local PostgreSQL');

  // 2. Banco Neon (se fornecido)
  if (neonUrl) {
    await syncSlugs(neonUrl, 'Neon PostgreSQL Cloud');
  }
}

main();
