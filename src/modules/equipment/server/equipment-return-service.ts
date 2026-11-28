import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateReturnTransition } from '../domain/custody-rules';

export async function returnHardwareToGestor(session: Session, serialNumber: string) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const existing = await tx.equipmentInventory.findUnique({
      where: { serialNumber },
      select: { id: true, status: true, currentConsumerAccountId: true, distributorOrgId: true },
    });
    if (!existing) throw new Error('Equipamento não encontrado.');
    if (existing.distributorOrgId !== session.organizationId) {
      throw new Error('Apenas o gestor distribuidor responsável pode recolher este totem.');
    }

    const transition = validateReturnTransition(existing.status);
    if (!transition.valid) throw new Error(transition.error);

    if (existing.currentConsumerAccountId) {
      await tx.contractItem.updateMany({
        where: { serialNumber, status: 'LIGADO' },
        data: { status: 'DESLIGADO', disabledAt: new Date() },
      });
    }

    return tx.equipmentInventory.update({
      where: { serialNumber },
      data: { status: 'ESTOQUE_GESTOR', currentConsumerAccountId: null },
    });
  });
}
