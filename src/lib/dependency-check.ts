import { prisma } from './prisma';

export interface CanDeleteResult {
  canDelete: boolean;
  reason?: string;
}

/**
 * Validação de dependências antes da exclusão lógica.
 * Regra do Sistema: "Todos os dados cadastrados só poderão ser excluídos caso não possuam dependência de dados em outras tabelas."
 */
export async function canDeleteEntity(
  entityType: 'Tenant' | 'User' | 'Rifa' | 'Prize' | 'Bilhete',
  id: string
): Promise<CanDeleteResult> {
  switch (entityType) {
    case 'Tenant': {
      const activeUsers = await prisma.user.count({
        where: { tenantId: id, isDeleted: false },
      });
      if (activeUsers > 0) {
        return {
          canDelete: false,
          reason: `Não é possível excluir o Tenant porque existem ${activeUsers} usuário(s) ativos vinculados.`,
        };
      }
      const activeRifas = await prisma.rifa.count({
        where: { tenantId: id, isDeleted: false },
      });
      if (activeRifas > 0) {
        return {
          canDelete: false,
          reason: `Não é possível excluir o Tenant porque existem ${activeRifas} rifa(s) ativas vinculadas.`,
        };
      }
      return { canDelete: true };
    }

    case 'User': {
      // Usuário não pode ser excluído se for autor de auditoria crítica ou tiver criado rifas
      const auditCount = await prisma.auditLog.count({
        where: { userId: id },
      });
      if (auditCount > 0) {
        return {
          canDelete: false,
          reason: `Não é possível excluir o usuário pois ele possui ${auditCount} registro(s) no histórico de auditoria.`,
        };
      }
      return { canDelete: true };
    }

    case 'Rifa': {
      const reservedTickets = await prisma.bilhete.count({
        where: {
          rifaId: id,
          status: { in: ['RESERVADO', 'PAGO'] },
          isDeleted: false,
        },
      });
      if (reservedTickets > 0) {
        return {
          canDelete: false,
          reason: `Não é possível excluir a rifa pois existem ${reservedTickets} bilhete(s) reservados ou pagos vinculados.`,
        };
      }
      return { canDelete: true };
    }

    case 'Prize': {
      const prize = await prisma.prize.findUnique({
        where: { id },
      });
      if (prize?.winnerTicketId) {
        return {
          canDelete: false,
          reason: 'Não é possível excluir um prêmio que já foi sorteado com ganhador definido.',
        };
      }
      return { canDelete: true };
    }

    case 'Bilhete': {
      const bilhete = await prisma.bilhete.findUnique({
        where: { id },
      });
      if (bilhete && (bilhete.status === 'PAGO' || bilhete.status === 'RESERVADO')) {
        return {
          canDelete: false,
          reason: `Não é possível excluir o bilhete porque ele está com status ${bilhete.status} e possui comprovante/comprador vinculado.`,
        };
      }
      return { canDelete: true };
    }

    default:
      return { canDelete: true };
  }
}
