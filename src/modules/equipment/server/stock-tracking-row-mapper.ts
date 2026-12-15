import { resolveActiveRequestCodes } from '../domain/request-link-rules';
import { deriveComodatoSummary } from '../domain/stock-comodato-rules';
import { deriveStockKitRole } from '../domain/stock-kit-role-rules';
import { deriveLicenseBillingSummary, type LicenseChargeSnapshot } from '../domain/stock-license-rules';
import { deriveStockLifecycleStage, selectCurrentContractRecord } from '../domain/stock-lifecycle-rules';
import { collectUniqueCharges } from './stock-tracking-charge-index';
import type { hydrateTrackingPageRecords } from './stock-tracking-hydrate-repository';
import type { StockLocationKind, StockTrackingRowDto } from './stock-tracking-types';

type HydratedBundle = Awaited<ReturnType<typeof hydrateTrackingPageRecords>>;
type HydratedInventory = HydratedBundle['inventories'][number];
type HydratedContract = HydratedBundle['contracts'][number];

function resolveLocation(rec: HydratedInventory): { readonly kind: StockLocationKind; readonly label: string } {
  if (rec.currentConsumerAccount) return { kind: 'CLIENT', label: rec.currentConsumerAccount.name };
  if (rec.assignedOrg) return { kind: 'INTEGRATOR', label: rec.assignedOrg.name };
  if (rec.distributorOrg) return { kind: 'MANAGER', label: rec.distributorOrg.name };
  return { kind: 'CENTRAL', label: 'Estoque Central Khroma' };
}

function readSupplierName(batch: HydratedInventory['batch']): string | null {
  if (!batch || !('supplier' in batch) || !batch.supplier) return null;
  return batch.supplier.name;
}

function mapBatchAndParties(rec: HydratedInventory) {
  return {
    batchCode: rec.batch?.code ?? null,
    supplierInvoiceNumber: rec.batch?.supplierInvoiceNumber ?? null,
    supplierName: readSupplierName(rec.batch),
    distributorName: rec.distributorOrg?.name ?? null,
    integratorName: rec.assignedOrg?.name ?? null,
    consumerName: rec.currentConsumerAccount?.name ?? null,
    lastDispatchDocNumber: rec.movements[0]?.dispatchDocument?.documentNumber ?? null,
  };
}

export function mapInventoryToTrackingRow(
  rec: HydratedInventory,
  contracts: readonly HydratedContract[],
  chargesByContract: Map<string, LicenseChargeSnapshot[]>,
  referenceNow: Date,
): StockTrackingRowDto {
  const currentContract = selectCurrentContractRecord(contracts.filter((ci) => ci.serialNumber === rec.serialNumber));
  const childServices = currentContract?.childServices ?? [];
  const relatedIds = currentContract ? [currentContract.id, ...childServices.map((svc) => svc.id)] : [];
  const comodatoLinks = rec.comodatoLinks.map((link) => ({
    linkStatus: link.status,
    totalInstallments: link.comodatoCharge.installmentsCount,
    installments: link.comodatoCharge.installments,
  }));
  const location = resolveLocation(rec);
  const requestCodes = resolveActiveRequestCodes(rec.status, rec.fulfillments);
  const bundleComponentCount = rec._count?.bundleComponents ?? 0;

  return {
    id: rec.id,
    serialNumber: rec.serialNumber,
    kitRole: deriveStockKitRole({ parentInventoryId: rec.parentInventoryId ?? null, bundleComponentCount }),
    parentSerialNumber: rec.parentInventory?.serialNumber ?? null,
    bundleComponentCount,
    productId: rec.product.id,
    productCode: rec.product.code,
    productName: rec.product.name,
    inventoryStatus: rec.status,
    lifecycleStage: deriveStockLifecycleStage({
      inventoryStatus: rec.status,
      inventoryActivation: rec.activationStatus,
      currentContract,
      childServices,
    }),
    comodato: deriveComodatoSummary(comodatoLinks, referenceNow),
    license: deriveLicenseBillingSummary({
      isInstalled: rec.status === 'INSTALADO',
      charges: collectUniqueCharges(relatedIds, chargesByContract),
      referenceNow,
    }),
    locationKind: location.kind,
    locationLabel: location.label,
    locationAddress: currentContract?.addressSnapshot ?? null,
    activeRequestCode: requestCodes.activeRequestCode,
    originRequestCode: requestCodes.originRequestCode,
    updatedAtIso: rec.updatedAt.toISOString(),
    ...mapBatchAndParties(rec),
  };
}
