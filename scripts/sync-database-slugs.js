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
  const cloudDbUrl = process.env.CLOUD_DATABASE_URL;

  // 1. Banco Local
  await syncSlugs(null, 'Local PostgreSQL');

  // 2. Banco em Nuvem (se fornecido)
  if (cloudDbUrl) {
    await syncSlugs(cloudDbUrl, 'PostgreSQL Nuvem');
  }
}

main();
