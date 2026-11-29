/**
 * Status de inventário e de lote do hardware.
 * Espelha os enums de `prisma/schema.prisma` para que as regras puras (R-05)
 * e os componentes de UI (R-04) não dependam do cliente do banco.
 */

export const EQUIPMENT_STATUSES = [
  'EM_ESTOQUE',
  'EM_TRANSITO_GESTOR',
  'ESTOQUE_GESTOR',
  'EM_TRANSITO_INTEGRADOR',
  'CONSIGNADO_INTEGRADOR',
  'INSTALADO',
  'RMA_DEFEITO',
  'BAIXADO',
] as const;

export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

export const EQUIPMENT_BATCH_STATUSES = [
  'ABERTO',
  'EM_RECEBIMENTO',
  'CONCLUIDO',
  'CANCELADO',
] as const;

export type EquipmentBatchStatus = (typeof EQUIPMENT_BATCH_STATUSES)[number];
