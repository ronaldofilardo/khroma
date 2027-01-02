import { executeSystemTransaction } from '@/server/tenant-transaction';
import { toNumber } from './amount';
import { createAsaasBoleto } from './asaas-charge-creator';
import { ensureGlobalAsaasCustomerForOrg } from './asaas-global-customer-resolver';

/**
 * Emite boletos reais no Asaas (fora de transação Prisma — R-40) para parcelas
 * de comodato ainda sem `asaasChargeId`.
 */
export async function emitAsaasBoletosForComodato(comodatoChargeId: string): Promise<number> {
  const charge = await executeSystemTransaction((tx) =>
    tx.comodatoCharge.findUnique({
      where: { id: comodatoChargeId },
      select: {
        id: true,
        organizationId: true,
        installments: {
          where: { asaasChargeId: null, status: { in: ['EMITIDA', 'VENCIDA'] } },
          orderBy: { installmentNumber: 'asc' },
          select: { id: true, installmentNumber: true, totalInstallments: true, amount: true, dueDate: true },
        },
      },
    }),
  );
  if (!charge || charge.installments.length === 0) return 0;

  const asaasCustomerId = await ensureGlobalAsaasCustomerForOrg(charge.organizationId);
  let issued = 0;
  for (const installment of charge.installments) {
    const asaasChargeId = await createAsaasBoleto({
      amount: toNumber(installment.amount),
      dueDate: installment.dueDate,
      description: `Comodato ${installment.installmentNumber}/${installment.totalInstallments}`,
      externalReference: installment.id,
      asaasCustomerId,
    });
    await executeSystemTransaction((tx) =>
      tx.comodatoInstallment.updateMany({
        where: { id: installment.id, organizationId: charge.organizationId, asaasChargeId: null },
        data: { asaasChargeId },
      }),
    );
    issued += 1;
  }
  return issued;
}
