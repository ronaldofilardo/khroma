import type { TenantTransaction } from '@/server/tenant-transaction';
import type { TrackingScopeFilter } from './stock-tracking-list-repository';

type DetailFetchOptions = {
  readonly scopeFilter?: TrackingScopeFilter;
  readonly includeSupplier?: boolean;
  readonly includeChargeAmounts?: boolean;
};

const KIT_MEMBER_SELECT = {
  serialNumber: true,
  status: true,
  product: { select: { code: true, name: true } },
} as const;

async function fetchDetailCharges(
  tx: TenantTransaction,
  contractIds: readonly string[],
  includeChargeAmounts: boolean,
) {
  if (contractIds.length === 0) return [];
  return tx.charge.findMany({
    where: {
      deletedAt: null,
      channel: { not: 'INTEGRADOR_ASAAS' },
      items: {
        some: {
          deletedAt: null,
          OR: [
            { contractItemId: { in: [...contractIds] } },
            { contractItemLinks: { some: { contractItemId: { in: [...contractIds] } } } },
          ],
        },
      },
    },
    orderBy: { dueDate: 'desc' },
    take: 24,
    select: {
      id: true, period: true, dueDate: true, status: true,
      ...(includeChargeAmounts ? { totalAmount: true } : {}),
      paidAt: true, boletoSentAt: true, integratorReportedPaidAt: true,
    },
  });
}

export async function fetchStockSerialDetailRecords(
  tx: TenantTransaction,
  serialNumber: string,
  options: DetailFetchOptions = {},
) {
  const includeSupplier = options.includeSupplier ?? true;
  const assignedOrgId = options.scopeFilter?.assignedOrgId;
  const distributorOrgId = options.scopeFilter?.distributorOrgId;
  const managerOrgId = options.scopeFilter?.managerOrgId;
  const where = {
    serialNumber,
    ...(assignedOrgId ? { assignedOrgId } : {}),
    ...(distributorOrgId ? { distributorOrgId } : {}),
    ...(managerOrgId ? { OR: [{ distributorOrgId: managerOrgId }, { assignedOrg: { managerId: managerOrgId } }] } : {}),
  };
  const equipment = await tx.equipmentInventory.findFirst({
    where,
    select: {
      id: true, serialNumber: true, productId: true, status: true, activationStatus: true,
      replacedBySerial: true, replacesSerial: true, parentInventoryId: true,
      parentInventory: {
        select: {
          ...KIT_MEMBER_SELECT,
          bundleComponents: { orderBy: { serialNumber: 'asc' }, select: KIT_MEMBER_SELECT },
        },
      },
      bundleComponents: { orderBy: { serialNumber: 'asc' }, select: KIT_MEMBER_SELECT },
      product: { select: { code: true, name: true } },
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
      movements: {
        orderBy: { occurredAt: 'desc' },
        take: 100,
        select: {
          id: true, fromStatus: true, toStatus: true, fromOrgId: true, toOrgId: true,
          reason: true, occurredAt: true,
          request: { select: { requestCode: true } },
          dispatchDocument: { select: { documentNumber: true } },
        },
      },
      comodatoLinks: {
        orderBy: { linkedAt: 'desc' },
        select: {
          status: true,
          comodatoCharge: {
            select: {
              installmentsCount: true,
              installments: {
                orderBy: { installmentNumber: 'asc' },
                select: {
                  id: true, installmentNumber: true, totalInstallments: true,
                  dueDate: true, amount: true, status: true, paidAt: true, integratorReportedPaidAt: true,
                },
              },
            },
          },
        },
      },
    },
  });
  if (!equipment) return null;

  const orgIds = [...new Set(equipment.movements.flatMap((mv) => [mv.fromOrgId, mv.toOrgId]).filter((id): id is string => Boolean(id)))];
  const [orgs, contracts] = await Promise.all([
    orgIds.length > 0 ? tx.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } }) : [],
    tx.contractItem.findMany({
      where: { serialNumber },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, consumerAccountId: true, status: true, activationStatus: true, deletedAt: true, replacedByItemId: true,
        installedAt: true, createdAt: true, addressSnapshot: true,
        consumerAccount: { select: { name: true } },
        childServices: {
          where: { deletedAt: null },
          select: { id: true, description: true, status: true, activationStatus: true },
        },
      },
    }),
  ]);

  const contractIds = contracts.flatMap((rec) => [rec.id, ...rec.childServices.map((svc) => svc.id)]);
  const charges = await fetchDetailCharges(tx, contractIds, options.includeChargeAmounts ?? true);
  return { equipment, orgs, contracts, charges };
}
