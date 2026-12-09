import type { EquipmentItemDto } from './types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export const DISTRIBUTOR_FIELD_STATUSES: readonly string[] = [
  'EM_TRANSITO_INTEGRADOR',
  'CONSIGNADO_INTEGRADOR',
  'INSTALADO',
  'RMA_DEFEITO',
  'BAIXADO',
];

export const RETURNABLE_FIELD_STATUSES: readonly string[] = [
  'CONSIGNADO_INTEGRADOR',
  'INSTALADO',
  'RMA_DEFEITO',
];

export function computeDistributorTabCounts(
  equipmentList: readonly EquipmentItemDto[],
  receivedRequests: readonly EquipmentRequestDto[],
) {
  return {
    inTransitCount: equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_GESTOR').length,
    readyStockCount: equipmentList.filter((equipment) => equipment.status === 'ESTOQUE_GESTOR').length,
    fieldStockCount: equipmentList.filter((equipment) => DISTRIBUTOR_FIELD_STATUSES.includes(equipment.status)).length,
    pendingRequestsCount: receivedRequests.filter((req) => req.status === 'PENDENTE').length,
  };
}
