import type { EquipmentItemDto } from './types';

export function groupInTransitByBatch(
  equipmentList: readonly EquipmentItemDto[],
): Record<string, EquipmentItemDto[]> {
  return equipmentList.reduce((acc, equipment) => {
    const code = equipment.batch?.code ?? 'Sem Lote';
    if (!acc[code]) acc[code] = [];
    acc[code].push(equipment);
    return acc;
  }, {} as Record<string, EquipmentItemDto[]>);
}
