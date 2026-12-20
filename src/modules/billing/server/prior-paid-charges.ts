import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Contagem de cobranças pagas da conta — fonte de verdade da "1ª licença"
 * (P3). A posição na lista é frágil porque cobranças canceladas mudam a
 * ordem; aqui só o histórico de quitação importa.
 */
export async function countPriorPaidCharges(
  tx: TenantTransaction,
  consumerAccountId: string,
  excludeChargeId: string,
): Promise<number> {
  const total = await tx.charge.count({
    where: {
      consumerAccountId,
      id: { not: excludeChargeId },
      status: 'PAGA',
      channel: { not: 'INTEGRADOR_ASAAS' },
      deletedAt: null,
    },
  });
  return typeof total === 'number' ? total : 0;
}
