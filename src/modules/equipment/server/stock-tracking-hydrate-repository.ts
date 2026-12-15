import type { TenantTransaction } from '@/server/tenant-transaction';
import { LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

type HydrateOptions = { readonly includeSupplier?: boolean };

export async function hydrateTrackingPageRecords(
  tx: TenantTransaction,
  pageIds: readonly string[],
  options: HydrateOptions = {},
) {
  if (pageIds.length === 0) {
    return { inventories: [], contracts: [], charges: [] };
  }
  const includeSupplier = options.includeSupplier ?? true;

  const inventories = await tx.equipmentInventory.findMany({
    where: { id: { in: [...pageIds] } },
    select: {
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
      currentConsumerAccount: { select: { name: true } },
      fulfillments: LATEST_FULFILLMENT_INCLUDE,
      movements: {
        where: { dispatchDocumentId: { not: null } },
        orderBy: { occurredAt: 'desc' },
        take: 1,
        select: { dispatchDocument: { select: { documentNumber: true } } },
      },
      comodatoLinks: {
        where: { status: { in: ['ACTIVE', 'RESERVED'] } },
        select: {
          status: true,
          comodatoCharge: {
            select: {
              installmentsCount: true,
              installments: {
                select: { status: true, dueDate: true, paidAt: true, integratorReportedPaidAt: true },
              },
            },
          },
        },
      },
    },
  });

  const serialNumbers = inventories.map((rec) => rec.serialNumber);
  const contracts = await tx.contractItem.findMany({
    where: { serialNumber: { in: serialNumbers }, deletedAt: null },
    select: {
      id: true, serialNumber: true, status: true, activationStatus: true,
      deletedAt: true, replacedByItemId: true, installedAt: true, createdAt: true, addressSnapshot: true,
      childServices: {
        where: { deletedAt: null, replacedByItemId: null },
        select: { id: true, status: true, activationStatus: true },
      },
    },
  });

  const contractIds = contracts.flatMap((rec) => [rec.id, ...rec.childServices.map((svc) => svc.id)]);
  const charges = contractIds.length === 0
    ? []
    : await tx.charge.findMany({
        where: {
          deletedAt: null,
          status: { notIn: ['CANCELADA', 'ESTORNADA'] },
          items: {
            some: {
              deletedAt: null,
              OR: [
                { contractItemId: { in: contractIds } },
                { contractItemLinks: { some: { contractItemId: { in: contractIds } } } },
              ],
            },
          },
        },
        select: {
          id: true, status: true, dueDate: true, period: true,
          paidAt: true, boletoSentAt: true, integratorReportedPaidAt: true,
          items: {
            where: { deletedAt: null },
            select: { contractItemId: true, contractItemLinks: { select: { contractItemId: true } } },
          },
        },
      });

  return { inventories, contracts, charges };
}
