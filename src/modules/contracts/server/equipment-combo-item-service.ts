import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { ComboEquipmentInput, CreatedComboEquipment } from '../combo-types';
import { createCatalogEquipment } from './combo-catalog-equipment-service';
import { createThirdPartyEquipment } from './combo-third-party-equipment-service';

/**
 * Roteia a criação de um item de equipamento do combo para o sub-domínio
 * correto: produto homologado de catálogo ou equipamento de terceiros.
 */
export async function createComboEquipmentEntry(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentComboId: string,
  input: ComboEquipmentInput,
  now: Date,
): Promise<CreatedComboEquipment> {
  if (input.kind === 'catalog') {
    return createCatalogEquipment(
      tx,
      session,
      consumerAccountId,
      equipmentComboId,
      input,
      now,
    );
  }
  return createThirdPartyEquipment(
    tx,
    session,
    consumerAccountId,
    equipmentComboId,
    input,
    now,
  );
}
