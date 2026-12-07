/**
 * Status e destino de um pedido de remessa de hardware.
 * Espelha os enums de `prisma/schema.prisma` sem depender do cliente do banco (R-04/R-05).
 */

export const EQUIPMENT_REQUEST_STATUSES = [
  'PENDENTE',
  'ATENDIDO',
  'RECUSADO',
  'CANCELADO',
  'ENCAMINHADO_SUPORTE',
] as const;

export type EquipmentRequestStatus = (typeof EQUIPMENT_REQUEST_STATUSES)[number];

export const EQUIPMENT_REQUEST_DESTINATIONS = [
  'GESTOR_DISTRIBUIDOR',
  'SUPORTE_CENTRAL',
] as const;

export type EquipmentRequestDestination = (typeof EQUIPMENT_REQUEST_DESTINATIONS)[number];
