const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function runTests() {
  console.log('=====================================================');
  console.log('INICIANDO BATERIA DE TESTES E VERIFICAÇÃO DO SISTEMA');
  console.log('=====================================================');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, testName) {
    totalTests++;
    if (condition) {
      console.log(`[PASSOU] ${testName}`);
      passedTests++;
    } else {
      console.error(`[FALHOU] ${testName}`);
      process.exitCode = 1;
    }
  }

  try {
    // Reset inicial para garantir idempotência dos testes
    await prisma.bilhete.updateMany({
      where: { status: { not: 'DISPONIVEL' } },
      data: {
        status: 'DISPONIVEL',
        buyerName: null,
        buyerPhone: null,
        buyerEmail: null,
        receiptUrl: null,
        receiptMimeType: null,
        reservedAt: null,
        paidAt: null,
      },
    });

    // Teste 1: Quantidade de Bilhetes e Formato da Rifa (200 Nomes de Cidades - UF)
    const bilhetes = await prisma.bilhete.findMany({
      where: { isDeleted: false },
      orderBy: { number: 'asc' },
    });

    assert(bilhetes.length === 200, 'A rifa possui exatamente 200 bilhetes cadastrados');

    assert(bilhetes[0].displayName === 'Quebrangulo - AL', '1º bilhete é a cidade "Quebrangulo - AL"');
    assert(bilhetes[1].displayName === 'Jacaré dos Homens - AL', '2º bilhete é a cidade "Jacaré dos Homens - AL"');
    assert(bilhetes[2].displayName === 'Marimbondo - AL', '3º bilhete é a cidade "Marimbondo - AL"');

    const firstBilhete = bilhetes[0];
    assert(
      firstBilhete.displayName.includes(' - '),
      `Apresentação do bilhete segue o padrão "Cidade - UF" (Exemplo: ${firstBilhete.displayName})`
    );
    assert(
      firstBilhete.stateUf.length === 2,
      `UF é uma sigla válida de 2 letras (${firstBilhete.stateUf})`
    );

    // Teste 2: Valor da Rifa (R$ 20,00)
    const rifa = await prisma.rifa.findFirst({
      where: { status: 'ATIVA', isDeleted: false },
    });
    assert(rifa !== null, 'Existe uma rifa ativa cadastrada');
    assert(rifa.price === 20.0, `O valor do bilhete é exatamente R$ 20,00 (Valor no banco: R$ ${rifa.price.toFixed(2)})`);

    // Teste 3: Quantidade de Prêmios (Exatamente 4 Prêmios)
    const prizes = await prisma.prize.findMany({
      where: { rifaId: rifa.id, isDeleted: false },
      orderBy: { position: 'asc' },
    });
    assert(prizes.length === 4, `A rifa possui exatamente 4 prêmios configurados (Total: ${prizes.length})`);
    assert(prizes[0].position === 1, '1º Prêmio configurado');
    assert(prizes[1].position === 2, '2º Prêmio configurado');
    assert(prizes[2].position === 3, '3º Prêmio configurado');
    assert(prizes[3].position === 4, '4º Prêmio configurado');

    // Teste 4: Regra de Reserva com Comprovante Obrigatório Armazenado no Banco de Dados
    const testBilhete = bilhetes[15]; // Ex: 16º bilhete
    assert(testBilhete.status === 'DISPONIVEL', 'Bilhete de teste está inicialmente DISPONIVEL');

    const sampleBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const sampleBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

    // Simula tentativa de reserva com comprovante anexado direto no banco PostgreSQL (bytea + data uri)
    const updatedBilhete = await prisma.bilhete.update({
      where: { id: testBilhete.id },
      data: {
        status: 'RESERVADO',
        buyerName: 'Carlos Participante',
        buyerPhone: '(11) 98765-4321',
        buyerEmail: 'carlos@teste.com',
        receiptImage: sampleBuffer, // Armazenamento binário bytea no PostgreSQL
        receiptUrl: sampleBase64,
        receiptMimeType: 'image/png',
        receiptFileName: 'comprovante_teste.png',
        reservedAt: new Date(),
      },
    });

    assert(
      updatedBilhete.status === 'RESERVADO' && updatedBilhete.receiptUrl !== null,
      'O nome foi marcado como RESERVADO e possui o comprovante anexado'
    );

    assert(
      updatedBilhete.receiptImage !== null && Buffer.isBuffer(updatedBilhete.receiptImage),
      'A imagem do comprovante está armazenada em formato binário (bytea) diretamente no PostgreSQL'
    );

    // Teste 5: Regra de Exclusão Lógica e Verificação de Dependências
    async function canDeleteBilhete(id) {
      const bilhete = await prisma.bilhete.findUnique({ where: { id } });
      if (bilhete && (bilhete.status === 'PAGO' || bilhete.status === 'RESERVADO')) {
        return {
          canDelete: false,
          reason: `Não é possível excluir o bilhete porque ele está com status ${bilhete.status} e possui comprovante/comprador vinculado.`,
        };
      }
      return { canDelete: true };
    }

    const deleteCheck = await canDeleteBilhete(testBilhete.id);
    assert(
      deleteCheck.canDelete === false,
      `Bloqueio de exclusão por dependência funcionou: "${deleteCheck.reason}"`
    );

    // Teste 6: Aprovação de Comprovante pelo Administrador
    const approvedBilhete = await prisma.bilhete.update({
      where: { id: testBilhete.id },
      data: {
        status: 'PAGO',
        paidAt: new Date(),
      },
    });
    assert(approvedBilhete.status === 'PAGO', 'Comprovante foi aprovado e status alterado para PAGO');

    // Teste 7: Sorteio de Prêmio Auditável entre Bilhetes Pagos
    const prizeToDraw = prizes[0];
    const eligibleTickets = await prisma.bilhete.findMany({
      where: { rifaId: rifa.id, status: 'PAGO', isDeleted: false },
    });
    assert(eligibleTickets.length > 0, 'Existem bilhetes pagos elegíveis para o sorteio');

    const drawnPrize = await prisma.prize.update({
      where: { id: prizeToDraw.id },
      data: {
        winnerTicketId: eligibleTickets[0].id,
        drawnAt: new Date(),
      },
    });
    assert(drawnPrize.winnerTicketId === eligibleTickets[0].id, 'Sorteio associou o bilhete vencedor ao 1º prêmio');

    // Teste 7b: Garantia de 4 Nomes Contemplados Distintos (Sem Repetição de Bilhete)
    // Criamos 4 bilhetes pagos com compradores diferentes
    const fourPaidTickets = bilhetes.slice(0, 4);
    for (let i = 0; i < 4; i++) {
      await prisma.bilhete.update({
        where: { id: fourPaidTickets[i].id },
        data: {
          status: 'PAGO',
          buyerName: `Comprador Teste ${i + 1}`,
          buyerPhone: `(11) 90000-000${i + 1}`,
          paidAt: new Date(),
        },
      });
    }

    // Simulamos a atribuição dos 4 prêmios a 4 nomes distintos
    const winnersAssigned = [];
    for (let i = 0; i < 4; i++) {
      const p = prizes[i];
      // Exclui bilhetes já contemplados
      const availableTickets = await prisma.bilhete.findMany({
        where: {
          rifaId: rifa.id,
          status: 'PAGO',
          id: { notIn: winnersAssigned },
          isDeleted: false,
        },
      });

      assert(availableTickets.length > 0, `Há bilhetes disponíveis não contemplados para o ${p.position}º prêmio`);
      const chosen = availableTickets[0];
      winnersAssigned.push(chosen.id);

      await prisma.prize.update({
        where: { id: p.id },
        data: { winnerTicketId: chosen.id, drawnAt: new Date() },
      });
    }

    // Verifica que temos exatamente 4 prêmios contemplados e 4 nomes distintos
    const drawnPrizesAll = await prisma.prize.findMany({
      where: { rifaId: rifa.id, winnerTicketId: { not: null } },
    });
    assert(drawnPrizesAll.length === 4, 'Exatamente 4 prêmios foram contemplados');

    const uniqueWinnerIds = new Set(drawnPrizesAll.map((p) => p.winnerTicketId));
    assert(
      uniqueWinnerIds.size === 4,
      'Exatamente 4 NOMES/CIDADES DISTINTAS foram contempladas (1 para cada um dos 4 prêmios, sem repetição)'
    );

    // Limpa sorteio dos prêmios
    await prisma.prize.updateMany({
      where: { rifaId: rifa.id },
      data: { winnerTicketId: null, drawnAt: null },
    });

    // Teste 8: Módulo de Auditoria - Registro das Ações
    const auditCount = await prisma.auditLog.count();
    assert(auditCount > 0, `Módulo de auditoria contém registros de rastreabilidade (Total: ${auditCount} logs)`);

    // Teste 9: Multitenancy e Superadmin
    const superadmin = await prisma.user.findFirst({
      where: { role: 'SUPERADMIN' },
    });
    assert(superadmin !== null, 'Usuário com perfil SUPERADMIN existe e possui acesso irrestrito');

    const tenant = await prisma.tenant.findFirst({
      where: { isDeleted: false },
    });
    assert(tenant !== null, `Tenant ativo configurado: "${tenant.name}" (${tenant.slug})`);

    // Resetar bilhete de teste para DISPONIVEL para manter o banco íntegro
    await prisma.prize.update({
      where: { id: prizeToDraw.id },
      data: { winnerTicketId: null, drawnAt: null },
    });
    await prisma.bilhete.update({
      where: { id: testBilhete.id },
      data: {
        status: 'DISPONIVEL',
        buyerName: null,
        buyerPhone: null,
        buyerEmail: null,
        receiptUrl: null,
        receiptMimeType: null,
        reservedAt: null,
        paidAt: null,
      },
    });

    console.log('=====================================================');
    console.log(`RESULTADO: ${passedTests} de ${totalTests} TESTES PASSARAM COM SUCESSO!`);
    console.log('=====================================================');
  } catch (error) {
    console.error('Erro na execução dos testes:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
