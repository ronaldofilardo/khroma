import { deriveComodatoSummary } from '../domain/stock-comodato-rules';
import { deriveLicenseBillingSummary } from '../domain/stock-license-rules';
import { deriveStockLifecycleStage, selectCurrentContractRecord } from '../domain/stock-lifecycle-rules';
import type { fetchStockSerialDetailRecords } from './stock-tracking-detail-repository';
import type { StockSerialDetailDto } from './stock-tracking-detail-types';
import { mapStockDetailKitInfo } from './stock-tracking-kit-mapper';

type DetailBundle = NonNullable<Awaited<ReturnType<typeof fetchStockSerialDetailRecords>>>;

const toIso = (val: Date | null): string | null => (val ? val.toISOString() : null);

function resolveDetailLocation(equipment: DetailBundle['equipment']): string {
  if (equipment.currentConsumerAccount) return `Cliente: ${equipment.currentConsumerAccount.name}`;
  if (equipment.assignedOrg) return `Integrador: ${equipment.assignedOrg.name}`;
  if (equipment.distributorOrg) return `Gestor: ${equipment.distributorOrg.name}`;
  return 'Estoque Central Khroma';
}

const resolveOrgLabel = (orgId: string | null, orgNames: Map<string, string>): string | null =>
  (orgId ? (orgNames.get(orgId) ?? 'Khroma / Origem') : null);

function mapDetailLists(bundle: DetailBundle, currentContractId: string | undefined) {
  const { equipment, orgs, contracts, charges } = bundle;
  const orgNames = new Map(orgs.map((org) => [org.id, org.name]));
  const primaryLink = equipment.comodatoLinks.find((link) => link.status === 'ACTIVE')
    ?? equipment.comodatoLinks.find((link) => link.status === 'RESERVED')
    ?? equipment.comodatoLinks[0];
  return {
    movements: equipment.movements.map((mov) => ({
      id: mov.id, fromStatus: mov.fromStatus, toStatus: mov.toStatus,
      fromOrgName: resolveOrgLabel(mov.fromOrgId, orgNames),
      toOrgName: resolveOrgLabel(mov.toOrgId, orgNames),
      requestCode: mov.request?.requestCode ?? null,
      dispatchDocNumber: mov.dispatchDocument?.documentNumber ?? null,
      reason: mov.reason, occurredAtIso: mov.occurredAt.toISOString(),
    })),
    comodatoInstallments: (primaryLink?.comodatoCharge.installments ?? []).map((inst) => ({
      id: inst.id, installmentNumber: inst.installmentNumber, totalInstallments: inst.totalInstallments,
      dueDateIso: inst.dueDate.toISOString(), amount: Number(inst.amount), status: inst.status,
      paidAtIso: toIso(inst.paidAt), integratorReportedPaidAtIso: toIso(inst.integratorReportedPaidAt),
    })),
    contractHistory: contracts.map((ci) => ({
      id: ci.id, consumerAccountId: ci.consumerAccountId, consumerName: ci.consumerAccount.name, status: ci.status,
      activationStatus: ci.activationStatus, addressSnapshot: ci.addressSnapshot,
      installedAtIso: toIso(ci.installedAt), isCurrent: currentContractId === ci.id,
      childServices: ci.childServices,
    })),
    licenseCharges: charges.map((ch) => ({
      id: ch.id, period: ch.period, dueDateIso: ch.dueDate.toISOString(),
      totalAmount: 'totalAmount' in ch && ch.totalAmount != null ? Number(ch.totalAmount) : null,
      status: ch.status,
      paidAtIso: toIso(ch.paidAt), boletoSentAtIso: toIso(ch.boletoSentAt),
      integratorReportedPaidAtIso: toIso(ch.integratorReportedPaidAt),
    })),
  };
}

export function mapStockSerialDetail(bundle: DetailBundle, referenceNow: Date): StockSerialDetailDto {
  const { equipment, contracts, charges } = bundle;
  const currentContract = selectCurrentContractRecord(contracts);
  const childServices = currentContract?.childServices ?? [];
  const comodatoLinks = equipment.comodatoLinks.map((link) => ({
    linkStatus: link.status,
    totalInstallments: link.comodatoCharge.installmentsCount,
    installments: link.comodatoCharge.installments,
  }));
  const batch = equipment.batch;
  const supplierName = batch && 'supplier' in batch && batch.supplier ? batch.supplier.name : null;

  return {
    serialNumber: equipment.serialNumber,
    productId: equipment.productId,
    productLabel: `${equipment.product.code} — ${equipment.product.name}`,
    batchCode: batch ? batch.code : null,
    supplierInvoiceNumber: batch ? batch.supplierInvoiceNumber : null,
    supplierName,
    inventoryStatus: equipment.status,
    lifecycleStage: deriveStockLifecycleStage({
      inventoryStatus: equipment.status, inventoryActivation: equipment.activationStatus,
      currentContract, childServices,
    }),
    comodato: deriveComodatoSummary(comodatoLinks, referenceNow),
    license: deriveLicenseBillingSummary({ isInstalled: equipment.status === 'INSTALADO', charges, referenceNow }),
    locationLabel: resolveDetailLocation(equipment),
    locationAddress: currentContract ? currentContract.addressSnapshot : null,
    replacedBySerial: equipment.replacedBySerial,
    replacesSerial: equipment.replacesSerial,
    kitInfo: mapStockDetailKitInfo(equipment),
    ...mapDetailLists(bundle, currentContract?.id),
  };
}
