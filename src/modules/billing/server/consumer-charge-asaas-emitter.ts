import { executeSystemTransaction } from '@/server/tenant-transaction';
import { toNumber } from './amount';
import { createAsaasBoleto } from './asaas-charge-creator';
import { ensureGlobalAsaasCustomerForConsumer } from './asaas-global-customer-resolver';

/**
 * Emite boletos reais no Asaas global (fora de transação Prisma — R-40)
 * para cobranças `channel: 'ASAAS'` recém-criadas ainda sem `asaasChargeId`.
 */
export async function emitAsaasBoletosForBatchCharges(
  organizationId: string,
  chargeIds: readonly string[],
): Promise<number> {
  if (chargeIds.length === 0) return 0;
  const charges = await executeSystemTransaction((tx) =>
    tx.charge.findMany({
      where: { id: { in: [...chargeIds] }, organizationId, channel: 'ASAAS', asaasChargeId: null },
      select: { id: true, consumerAccountId: true, period: true, totalAmount: true, dueDate: true },
    }),
  );
  let issued = 0;
  for (const charge of charges) {
    const asaasCustomerId = await ensureGlobalAsaasCustomerForConsumer(charge.consumerAccountId);
    const asaasChargeId = await createAsaasBoleto({
      amount: toNumber(charge.totalAmount),
      dueDate: charge.dueDate,
      description: `Mensalidade ${charge.period}`,
      externalReference: charge.id,
      asaasCustomerId,
    });
    await executeSystemTransaction((tx) =>
      tx.charge.updateMany({
        where: { id: charge.id, organizationId, asaasChargeId: null },
        data: { asaasChargeId },
      }),
    );
    issued += 1;
  }
  return issued;
}
