import type { TenantTransaction } from '@/server/tenant-transaction';
import { releaseBlocks } from './access-block-service';

/**
 * Libera o bloqueio de acesso da conta apenas quando não restar nenhuma
 * cobrança separada (equipamentos × serviços) em aberto da 1ª licença.
 * Assim, confirmar um boleto não libera a conta com o outro grupo pendente.
 */
export async function releaseAccountBlockWhenFullyPaid(
  tx: TenantTransaction,
  input: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly excludeChargeId: string;
    readonly reason: string;
  },
): Promise<number> {
  const remaining = await tx.charge.count({
    where: {
      consumerAccountId: input.consumerAccountId,
      id: { not: input.excludeChargeId },
      deletedAt: null,
      channel: { not: 'INTEGRADOR_ASAAS' },
      status: { in: ['EMITIDA', 'VENCIDA'] },
    },
  });
  if ((typeof remaining === 'number' ? remaining : 0) > 0) return 0;

  if (typeof tx.comodatoInstallment?.count === 'function') {
    const overdueComodato = await tx.comodatoInstallment.count({
      where: {
        organizationId: input.organizationId,
        status: 'VENCIDA',
        comodatoCharge: { consumerAccountId: input.consumerAccountId, deletedAt: null },
      },
    });
    if ((typeof overdueComodato === 'number' ? overdueComodato : 0) > 0) return 0;
  }

  return releaseBlocks(tx, input.organizationId, {
    scope: 'CONTA',
    consumerAccountId: input.consumerAccountId,
    reason: input.reason,
  });
}
