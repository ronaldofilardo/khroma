import type { findEquipmentBySerial } from './equipment-repository';
import type { loadContractSnapshot } from './entitlement-verify-queries';

type ContractSnapshot = Awaited<ReturnType<typeof loadContractSnapshot>>;
type EquipmentSnapshot = Awaited<ReturnType<typeof findEquipmentBySerial>>;

function resolveProductCode(contractEntry: ContractSnapshot, equipment: EquipmentSnapshot): string {
  const parentCode = contractEntry?.parentItem?.product?.code;
  if (parentCode) return parentCode;
  if (contractEntry?.product?.isHardware) return contractEntry.product.code;
  if (equipment?.product?.code) return equipment.product.code;
  return 'N/A';
}

function resolveServiceCode(contractEntry: ContractSnapshot): string {
  if (!contractEntry?.product) return 'N/A';
  if (contractEntry.parentItem) return contractEntry.product.code;
  if (contractEntry.product.isHardware) return 'N/A';
  return contractEntry.product.code;
}

function resolveHardwareModel(contractEntry: ContractSnapshot, equipment: EquipmentSnapshot): string {
  if (equipment?.product?.name) return equipment.product.name;
  if (contractEntry?.parentItem?.product?.name) return contractEntry.parentItem.product.name;
  if (contractEntry?.thirdPartyName) return contractEntry.thirdPartyName;
  if (contractEntry?.product?.name) return contractEntry.product.name;
  return 'Equipamento / Serviço Vinculado';
}

function resolveTotalMonths(contractEntry: ContractSnapshot, equipment: EquipmentSnapshot): number {
  if (equipment) return equipment.comodatoMonthsTotal;
  if (contractEntry?.product?.comodatoMonths) return contractEntry.product.comodatoMonths;
  if (contractEntry?.parentItem?.product?.comodatoMonths) return contractEntry.parentItem.product.comodatoMonths;
  return 24;
}

export function resolveDisplayMetadata(contractEntry: ContractSnapshot, equipment: EquipmentSnapshot) {
  const totalMonths = resolveTotalMonths(contractEntry, equipment);
  const elapsedMonths = equipment ? equipment.comodatoMonthsElapsed : 0;

  return {
    productCode: resolveProductCode(contractEntry, equipment),
    serviceCode: resolveServiceCode(contractEntry),
    hardwareModel: resolveHardwareModel(contractEntry, equipment),
    comodato: {
      totalMonths,
      elapsedMonths,
      remainingMonths: Math.max(0, totalMonths - elapsedMonths),
    },
  };
}
