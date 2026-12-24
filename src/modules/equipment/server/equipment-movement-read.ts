import { NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import type { EquipmentTimelineDto } from '../domain/movement-types';

export async function getEquipmentMovementTimeline(
  session: Session,
  serialNumber: string,
): Promise<EquipmentTimelineDto> {
  assertAuthorized(session, 'equipment:receive');
  const trimmed = serialNumber.trim();
  if (!trimmed) throw new ValidationError('Número de série inválido.');

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const equipment = await tx.equipmentInventory.findUnique({
      where: { serialNumber: trimmed },
      select: {
        serialNumber: true,
        status: true,
        activationStatus: true,
        replacedBySerial: true,
        replacesSerial: true,
        product: { select: { code: true, name: true } },
        parentInventory: { select: { serialNumber: true } },
        bundleComponents: { select: { serialNumber: true, status: true } },
        movements: {
          orderBy: { occurredAt: 'desc' },
          take: 100,
          select: {
            id: true, fromStatus: true, toStatus: true,
            fromOrgId: true, toOrgId: true, requestId: true,
            request: { select: { requestCode: true } },
            reason: true, occurredAt: true,
          },
        },
      },
    });
    if (!equipment) throw new NotFoundError('Equipamento não encontrado ou fora do seu escopo.');

    const orgIds = [
      ...new Set(
        equipment.movements
          .flatMap((mov) => [mov.fromOrgId, mov.toOrgId])
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const orgs = orgIds.length > 0
      ? await tx.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
      : [];
    const orgNames = new Map(orgs.map((org) => [org.id, org.name]));

    return {
      serialNumber: equipment.serialNumber,
      productLabel: `${equipment.product.code} — ${equipment.product.name}`,
      status: equipment.status,
      activationStatus: equipment.activationStatus,
      replacedBySerial: equipment.replacedBySerial,
      replacesSerial: equipment.replacesSerial,
      parentSerial: equipment.parentInventory?.serialNumber ?? null,
      components: equipment.bundleComponents,
      movements: equipment.movements.map((mov) => ({
        id: mov.id,
        fromStatus: mov.fromStatus,
        toStatus: mov.toStatus,
        fromOrgName: mov.fromOrgId ? (orgNames.get(mov.fromOrgId) ?? mov.fromOrgId) : null,
        toOrgName: mov.toOrgId ? (orgNames.get(mov.toOrgId) ?? mov.toOrgId) : null,
        requestId: mov.requestId,
        requestCode: mov.request?.requestCode ?? null,
        reason: mov.reason,
        occurredAt: mov.occurredAt.toISOString(),
      })),
    };
  });
}
