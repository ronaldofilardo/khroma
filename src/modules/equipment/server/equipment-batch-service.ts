import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export type AddEquipmentBatchInput = {
  readonly productId: string;
  readonly serialNumbersText: string;
  readonly assignedOrgId?: string | null;
  readonly comodatoMonths?: number | null;
};

export async function addEquipmentBatch(
  session: Session,
  input: AddEquipmentBatchInput,
): Promise<number> {
  assertAuthorized(session, 'config:product:manage');

  const serials = input.serialNumbersText
    .split(/[\n,;]+/)
    .map((serial) => serial.trim().toUpperCase())
    .filter((serial) => serial.length > 0);

  if (serials.length === 0) return 0;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    let targetOrgId = input.assignedOrgId?.trim() || null;
    if (!targetOrgId) {
      const fallbackOrg = await tx.organization.findFirst({
        where: { kind: 'PARCEIRA', deletedAt: null },
        select: { id: true },
      });
      targetOrgId = fallbackOrg?.id ?? session.organizationId;
    }

    let createdCount = 0;
    for (const serialNumber of serials) {
      const existing = await tx.equipmentInventory.findUnique({
        where: { serialNumber },
        select: { id: true },
      });
      if (!existing) {
        await tx.equipmentInventory.create({
          data: {
            serialNumber,
            productId: input.productId,
            assignedOrgId: targetOrgId,
            comodatoMonthsTotal: input.comodatoMonths ?? 24,
            comodatoMonthsElapsed: 0,
            status: 'CONSIGNADO_INTEGRADOR',
          },
        });
        createdCount++;
      }
    }
    return createdCount;
  });
}
