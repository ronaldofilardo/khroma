import type { ComodatoInventoryLinkStatus } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

const ACTIVE_COMODATO_STATUSES: ComodatoInventoryLinkStatus[] = ['ACTIVE', 'RESERVED'];

type HydrateOptions = {
  readonly includeSupplier?: boolean;
  readonly includeLocation?: boolean;
};

function buildInventorySelect(includeSupplier: boolean, includeLocation: boolean) {
  return {
    id: true,
    serialNumber: true,
    parentInventoryId: true,
    parentInventory: { select: { serialNumber: true } },
    _count: { select: { bundleComponents: true } },
    status: true,
    activationStatus: true,
    updatedAt: true,
    product: { select: { id: true, code: true, name: true } },
    batch: {
      select: {
        code: true,
        supplierInvoiceNumber: true,
        ...(includeSupplier ? { supplier: { select: { name: true } } } : {}),
      },
    },
    distributorOrg: { select: { name: true } },
    assignedOrg: { select: { name: true } },
    currentConsumerAccount: { select: { name: true, ...(includeLocation ? { cep: true } : {}) } },
    fulfillments: LATEST_FULFILLMENT_INCLUDE,
    movements: {
      where: { dispatchDocumentId: { not: null } },
      orderBy: { occurredAt: 'desc' as const },
      take: 1,
      select: { dispatchDocument: { select: { documentNumber: true } } },
    },
    comodatoLinks: {
      where: { status: { in: ACTIVE_COMODATO_STATUSES } },
      select: {
        status: true,
        comodatoCharge: {
          select: {
            installmentsCount: true,
            installments: { select: { status: true, dueDate: true, paidAt: true, integratorReportedPaidAt: true } },
          },
        },
      },
    },
  };
}

async function queryRelatedCharges(tx: TenantTransaction, contractIds: readonly string[]) {
  if (contractIds.length === 0) return [];
  const itemMatch = {
    deletedAt: null,
    OR: [
      { contractItemId: { in: [...contractIds] } },
      { contractItemLinks: { some: { contractItemId: { in: [...contractIds] } } } },
    ],
  };
  return tx.charge.findMany({
    where: {
      deletedAt: null,
      channel: { not: 'INTEGRADOR_ASAAS' },
      status: { notIn: ['CANCELADA', 'ESTORNADA'] },
      items: { some: itemMatch },
    },
    orderBy: { dueDate: 'desc' },
    select: {
      id: true, status: true, dueDate: true, period: true,
      paidAt: true, boletoSentAt: true, integratorReportedPaidAt: true,
      items: {
        where: itemMatch,
        select: { contractItemId: true, contractItemLinks: { select: { contractItemId: true } } },
      },
    },
  });
}

export async function hydrateTrackingPageRecords(
  tx: TenantTransaction,
  pageIds: readonly string[],
  options: HydrateOptions = {},
) {
  if (pageIds.length === 0) {
    return { inventories: [], contracts: [], charges: [] };
  }
  const includeSupplier = options.includeSupplier ?? true;
  const includeLocation = options.includeLocation ?? false;

  const inventories = await tx.equipmentInventory.findMany({
    where: { id: { in: [...pageIds] } },
    select: buildInventorySelect(includeSupplier, includeLocation),
  });
  const serialNumbers = inventories.map((rec) => rec.serialNumber);
  const contracts = await tx.contractItem.findMany({
    where: { serialNumber: { in: serialNumbers }, deletedAt: null, replacedByItemId: null },
    select: {
      id: true, serialNumber: true, status: true, activationStatus: true,
      deletedAt: true, replacedByItemId: true, installedAt: true, createdAt: true, addressSnapshot: true,
      ...(includeLocation ? { latitude: true, longitude: true, accuracyMeters: true } : {}),
      childServices: { where: { deletedAt: null, replacedByItemId: null }, select: { id: true, status: true, activationStatus: true } },
    },
  });
  const contractIds = contracts.flatMap((rec) => [rec.id, ...rec.childServices.map((svc) => svc.id)]);
  const charges = await queryRelatedCharges(tx, contractIds);
  return { inventories, contracts, charges };
}
