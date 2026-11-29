import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateCentralDispatch } from '../domain/batch-rules';

/** Despacha estoque central para o distribuidor (EM_ESTOQUE → EM_TRANSITO_GESTOR). */
export async function dispatchCentralStockToDistributor(
  session: Session,
  input: { readonly serialNumbers: readonly string[]; readonly distributorOrgId: string },
) {
  assertAuthorized(session, 'config:product:manage');

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const distributor = await tx.organization.findUnique({
      where: { id: input.distributorOrgId },
      select: { id: true, isDistributor: true },
    });
    const validation = validateCentralDispatch({
      distributor,
      currentStatus: 'EM_ESTOQUE',
    });
    if (!validation.valid) throw new Error(validation.error);

    return tx.equipmentInventory.updateMany({
      where: {
        serialNumber: { in: [...input.serialNumbers] },
        status: 'EM_ESTOQUE',
      },
      data: {
        distributorOrgId: input.distributorOrgId,
        status: 'EM_TRANSITO_GESTOR',
        updatedBy: session.userId,
      },
    });
  });
}
