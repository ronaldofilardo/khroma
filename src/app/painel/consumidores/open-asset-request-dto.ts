import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';

/** Resumo de um pedido de remessa em aberto associado ao ativo. */
export type OpenAssetRequestDto = {
  readonly id: string;
  readonly requestCode: string;
  readonly status: EquipmentRequestStatus;
  readonly createdAt: string;
};
