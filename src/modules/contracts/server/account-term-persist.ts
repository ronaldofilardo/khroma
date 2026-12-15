import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  isValidContractTermMonths,
  resolveContractTermMonths,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';

/**
 * Persiste `contractTermMonths` na `ConsumerAccount` enquanto os termos comerciais
 * ainda não estiverem travados (`IntegratorAccountMarginDefault`).
 * Retorna o prazo efetivo da conta (travado ou recém-gravado).
 */
export async function resolveOrPersistAccountTermMonths(
  tx: TenantTransaction,
  consumerAccountId: string,
  requestedTerm?: number,
): Promise<ContractTermMonths> {
  if (typeof tx.consumerAccount?.findUnique !== 'function') {
    return resolveContractTermMonths(requestedTerm);
  }
  const account = await tx.consumerAccount.findUnique({
    where: { id: consumerAccountId },
    select: { contractTermMonths: true },
  });
  const currentTerm = resolveContractTermMonths(account?.contractTermMonths);
  if (!isValidContractTermMonths(requestedTerm) || requestedTerm === currentTerm) {
    return currentTerm;
  }

  const locked = tx.integratorAccountMarginDefault
    ? await tx.integratorAccountMarginDefault.findUnique({
        where: { consumerAccountId },
        select: { id: true },
      })
    : null;
  if (locked !== null) {
    return currentTerm;
  }

  await tx.consumerAccount.update({
    where: { id: consumerAccountId },
    data: { contractTermMonths: requestedTerm },
  });
  return requestedTerm;
}
