import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Desliga contratos e limpa `serialNumber` de todos os ativos devolvidos
 * (pai e componentes de kit) e seus serviços filhos vinculados.
 */
export async function cleanupReturnedContractItems(
  tx: TenantTransaction,
  consumerAccountId: string,
  serialNumbers: readonly string[],
  now: Date,
): Promise<void> {
  if (serialNumbers.length === 0) return;

  await tx.contractItem.updateMany({
    where: {
      consumerAccountId,
      serialNumber: { in: [...serialNumbers] },
      deletedAt: null,
    },
    data: {
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
      disabledAt: now,
      serialNumber: null,
    },
  });

  await tx.contractItem.updateMany({
    where: {
      parentItem: {
        consumerAccountId,
        serialNumber: { in: [...serialNumbers] },
      },
      deletedAt: null,
      status: 'LIGADO',
    },
    data: {
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
      disabledAt: now,
    },
  });
}
