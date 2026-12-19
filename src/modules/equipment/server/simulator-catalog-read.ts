import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export type SimulatorCatalogOption = {
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
};

export async function listSimulatorCatalogOptions(
  session: Session,
): Promise<readonly SimulatorCatalogOption[]> {
  assertAuthorized(session, 'equipment:signal:simulate');

  return executeTenantTransaction(session, 'equipment:signal:simulate', async (tx) => {
    return tx.product.findMany({
      where: { deletedAt: null, active: true },
      select: { code: true, name: true, isHardware: true },
      orderBy: { code: 'asc' },
    });
  });
}
