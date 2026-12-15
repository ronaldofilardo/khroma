import { deriveStockKitRole } from '../domain/stock-kit-role-rules';
import type { fetchStockSerialDetailRecords } from './stock-tracking-detail-repository';
import type { StockDetailKitInfoDto, StockDetailKitMemberDto } from './stock-tracking-detail-types';

type DetailEquipment = NonNullable<Awaited<ReturnType<typeof fetchStockSerialDetailRecords>>>['equipment'];
type RawKitMember = DetailEquipment['bundleComponents'][number];

function toKitMember(rec: RawKitMember): StockDetailKitMemberDto {
  return {
    serialNumber: rec.serialNumber,
    productLabel: `${rec.product.code} — ${rec.product.name}`,
    status: rec.status,
  };
}

export function mapStockDetailKitInfo(equipment: DetailEquipment): StockDetailKitInfoDto {
  const components = equipment.bundleComponents.map(toKitMember);
  const parent = equipment.parentInventory ? toKitMember(equipment.parentInventory) : null;
  const siblings = (equipment.parentInventory?.bundleComponents ?? [])
    .filter((member) => member.serialNumber !== equipment.serialNumber)
    .map(toKitMember);

  return {
    kitRole: deriveStockKitRole({
      parentInventoryId: equipment.parentInventoryId,
      bundleComponentCount: components.length,
    }),
    parent,
    siblings,
    components,
  };
}
