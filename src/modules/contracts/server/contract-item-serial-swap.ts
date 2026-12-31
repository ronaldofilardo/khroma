import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import {
  isKhromaTrackedHardware,
  markInventoryInstalled,
  releaseInventoryToConsigned,
} from './contract-inventory-sync';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

/** Troca o vínculo de estoque consignado ao alterar o S/N de hardware Khroma. */
export async function swapAssetSerialInventory(
  tx: TenantTransaction,
  asset: {
    readonly id: string;
    readonly consumerAccountId: string;
    readonly serialNumber: string | null;
    readonly status: string;
    readonly product: { readonly isHardware: boolean; readonly code: string };
  },
  trimmedSn: string | null,
  organizationId: string,
): Promise<void> {
  if (!trimmedSn && asset.status === 'LIGADO') {
    throw new ValidationError(
      'O Número de Série (S/N) é obrigatório para equipamentos físicos com licença ligada.',
      { serialNumber: ['Informe o Número de Série (S/N) do equipamento.'] },
    );
  }
  if (trimmedSn) {
    await assertHardwareSerialAvailable(tx, asset.product, trimmedSn, organizationId, asset.id);
  }
  if (asset.serialNumber) {
    await releaseInventoryToConsigned(tx, {
      serialNumber: asset.serialNumber,
      organizationId,
      consumerAccountId: asset.consumerAccountId,
    });
    if (asset.serialNumber !== trimmedSn) {
      await emitXeqmateSignalsForItems(tx, { contractItemIds: [asset.id], trigger: 'MANUALLY_DISABLED', authorized: false, status: 'HARDWARE_INACTIVE', reason: 'S/N substituído no equipamento do cliente.' });
    }
  }
  if (trimmedSn) {
    await markInventoryInstalled(tx, {
      serialNumber: trimmedSn,
      organizationId,
      consumerAccountId: asset.consumerAccountId,
      tracked: isKhromaTrackedHardware(asset.product),
      now: new Date(),
    });
  }
}
