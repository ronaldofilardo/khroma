import type { TenantTransaction } from '@/server/tenant-transaction';
import { lockConsumerAccount } from './consumer-crm-service';

/**
 * Resolve a conta, adquire `lockConsumerAccount` e relê o ativo sob lock
 * para evitar decisões em cima de snapshot anterior à trava (TOCTOU).
 */
export async function lockAndLoadContractItemForDelete(
  tx: TenantTransaction,
  itemId: string,
  organizationId: string,
) {
  const ref = await tx.contractItem.findFirst({
    where: { id: itemId, organizationId, deletedAt: null },
    select: { consumerAccountId: true },
  });
  if (ref === null) return null;
  await lockConsumerAccount(tx, ref.consumerAccountId);
  return tx.contractItem.findFirst({
    where: { id: itemId, organizationId, deletedAt: null },
    include: {
      product: { select: { id: true, code: true, name: true } },
      consumerAccount: { select: { id: true, name: true } },
      childServices: {
        where: { deletedAt: null },
        select: { id: true, description: true, productId: true, status: true, activationStatus: true },
      },
      replacedFromItem: { select: { id: true } },
    },
  });
}

export async function lockAndLoadContractItemForUpdate(
  tx: TenantTransaction,
  itemId: string,
  organizationId: string,
) {
  const ref = await tx.contractItem.findFirst({
    where: { id: itemId, organizationId, deletedAt: null },
    select: { consumerAccountId: true },
  });
  if (ref === null) return null;
  await lockConsumerAccount(tx, ref.consumerAccountId);
  return tx.contractItem.findFirst({
    where: { id: itemId, organizationId, deletedAt: null },
    include: {
      product: { select: { id: true, code: true, name: true, isHardware: true } },
      consumerAccount: { select: { id: true, name: true } },
    },
  });
}
