import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  isValidContractTermMonths,
  resolveContractTermMonths,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';

/**
 * Persiste `contractTermMonths` na `ConsumerAccount` enquanto os termos comerciais
 * ainda não estiverem travados (`lockedAt` / `dueDayLockedAt`).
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
    select: { contractTermMonths: true, dueDayLockedAt: true },
  });
  const currentTerm = resolveContractTermMonths(account?.contractTermMonths);
  if (!isValidContractTermMonths(requestedTerm) || requestedTerm === currentTerm) {
    return currentTerm;
  }

  const lockedDefault = tx.integratorAccountMarginDefault
    ? await tx.integratorAccountMarginDefault.findUnique({
        where: { consumerAccountId },
        select: { lockedAt: true },
      })
    : null;
  if (account?.dueDayLockedAt || lockedDefault?.lockedAt) {
    return currentTerm;
  }

  await tx.consumerAccount.update({
    where: { id: consumerAccountId },
    data: { contractTermMonths: requestedTerm },
  });
  return requestedTerm;
}
