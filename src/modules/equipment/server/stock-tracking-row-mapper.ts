import { resolveActiveRequestCodes } from '../domain/request-link-rules';
import { deriveComodatoSummary } from '../domain/stock-comodato-rules';
import { deriveStockKitRole } from '../domain/stock-kit-role-rules';
import { deriveLicenseBillingSummary, type LicenseChargeSnapshot } from '../domain/stock-license-rules';
import { deriveStockLifecycleStage, selectCurrentContractRecord } from '../domain/stock-lifecycle-rules';
import { deriveEffectiveActivationStatus, resolveEquipmentLocation } from '../domain/stock-location-rules';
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

function readLocationFields(rec: HydratedInventory, contract: HydratedContract | null, includeLocation: boolean) {
  const account = rec.currentConsumerAccount;
  const consumerCep = account && 'cep' in account && typeof account.cep === 'string' ? account.cep : null;
  const latitude = contract && 'latitude' in contract ? contract.latitude : null;
  const longitude = contract && 'longitude' in contract ? contract.longitude : null;
  const accuracyMeters = contract && 'accuracyMeters' in contract && typeof contract.accuracyMeters === 'number' ? contract.accuracyMeters : null;
  return resolveEquipmentLocation({ includeLocation, latitude, longitude, accuracyMeters, installedAt: contract?.installedAt ?? null, consumerCep });
}

function mapBatchMeta(batch: HydratedInventory['batch']) {
  const supplierName = batch && 'supplier' in batch && batch.supplier ? batch.supplier.name : null;
  return {
    batchCode: batch?.code ?? null,
    supplierInvoiceNumber: batch?.supplierInvoiceNumber ?? null,
    supplierName,
  };
}

function mapPartyMeta(rec: HydratedInventory) {
  const requestCodes = resolveActiveRequestCodes(rec.status, rec.fulfillments);
  return {
    distributorName: rec.distributorOrg?.name ?? null,
    integratorName: rec.assignedOrg?.name ?? null,
    consumerName: rec.currentConsumerAccount?.name ?? null,
    activeRequestCode: requestCodes.activeRequestCode,
    originRequestCode: requestCodes.originRequestCode,
    lastDispatchDocNumber: rec.movements[0]?.dispatchDocument?.documentNumber ?? null,
  };
}

function mapComodato(rec: HydratedInventory, referenceNow: Date) {
  const links = rec.comodatoLinks.map((link) => ({
    linkStatus: link.status,
    totalInstallments: link.comodatoCharge.installmentsCount,
    installments: link.comodatoCharge.installments,
  }));
  return deriveComodatoSummary(links, referenceNow);
}

export function mapInventoryToTrackingRow(
  rec: HydratedInventory,
  contracts: readonly HydratedContract[],
  chargesByContract: Map<string, LicenseChargeSnapshot[]>,
  referenceNow: Date,
  includeLocation = false,
): StockTrackingRowDto {
  const currentContract = selectCurrentContractRecord(contracts.filter((ci) => ci.serialNumber === rec.serialNumber));
  const childServices = currentContract?.childServices ?? [];
  const relatedIds = currentContract ? [currentContract.id, ...childServices.map((svc) => svc.id)] : [];
  const location = resolveLocation(rec);
  const bundleComponentCount = rec._count?.bundleComponents ?? 0;
  const stageInput = { inventoryStatus: rec.status, inventoryActivation: rec.activationStatus, currentContract, childServices };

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
    lifecycleStage: deriveStockLifecycleStage(stageInput),
    effectiveActivationStatus: deriveEffectiveActivationStatus(stageInput),
    comodato: mapComodato(rec, referenceNow),
    license: deriveLicenseBillingSummary({ isInstalled: rec.status === 'INSTALADO', charges: collectUniqueCharges(relatedIds, chargesByContract), referenceNow }),
    locationKind: location.kind,
    locationLabel: location.label,
    locationAddress: currentContract?.addressSnapshot ?? null,
    ...readLocationFields(rec, currentContract, includeLocation),
    updatedAtIso: rec.updatedAt.toISOString(),
    ...mapBatchMeta(rec.batch),
    ...mapPartyMeta(rec),
  };
}
