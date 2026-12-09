import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { resolveActiveRequestCodes } from '../domain/request-link-rules';
import { LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

export type RegionalEquipmentRecordDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly productName: string;
  readonly status: string;
  readonly assignedIntegratorName: string | null;
  readonly consumerAccountName: string | null;
  readonly componentsCount: number;
  readonly componentSerials: readonly string[];
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
};

export type GestorRegionalTraceSummaryDto = {
  readonly inDistributorStockCount: number;
  readonly inTransitCount: number;
  readonly consignedWithIntegratorsCount: number;
  readonly installedCount: number;
  readonly totalRegionalFleet: number;
  readonly fleet: readonly RegionalEquipmentRecordDto[];
};

export async function getGestorRegionalEquipmentTrace(
  session: Session,
): Promise<GestorRegionalTraceSummaryDto> {
  assertAuthorized(session, 'distribution:read');

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const integrators = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true },
    });

    const integratorIds = integrators.map((integ) => integ.id);

    const records = await tx.equipmentInventory.findMany({
      where: {
        OR: [
          { distributorOrgId: session.organizationId },
          { assignedOrgId: { in: integratorIds } },
        ],
        parentInventoryId: null,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true } },
        assignedOrg: { select: { name: true } },
        currentConsumerAccount: { select: { name: true } },
        bundleComponents: { select: { serialNumber: true } },
        fulfillments: LATEST_FULFILLMENT_INCLUDE,
      },
    });

    let inDistributorStock = 0;
    let inTransit = 0;
    let consigned = 0;
    let installed = 0;

    const fleet: RegionalEquipmentRecordDto[] = records.map((record) => {
      if (record.status === 'ESTOQUE_GESTOR') inDistributorStock += 1;
      else if (record.status === 'EM_TRANSITO_INTEGRADOR' || record.status === 'EM_TRANSITO_GESTOR') inTransit += 1;
      else if (record.status === 'CONSIGNADO_INTEGRADOR') consigned += 1;
      else if (record.status === 'INSTALADO') installed += 1;

      const codes = resolveActiveRequestCodes(record.status, record.fulfillments ?? []);

      return {
        id: record.id,
        serialNumber: record.serialNumber,
        productName: record.product.name,
        status: record.status,
        assignedIntegratorName: record.assignedOrg?.name ?? null,
        consumerAccountName: record.currentConsumerAccount?.name ?? null,
        componentsCount: record.bundleComponents.length,
        componentSerials: record.bundleComponents.map((comp) => comp.serialNumber),
        activeRequestCode: codes.activeRequestCode,
        originRequestCode: codes.originRequestCode,
      };
    });

    return {
      inDistributorStockCount: inDistributorStock,
      inTransitCount: inTransit,
      consignedWithIntegratorsCount: consigned,
      installedCount: installed,
      totalRegionalFleet: records.length,
      fleet,
    };
  });
}
