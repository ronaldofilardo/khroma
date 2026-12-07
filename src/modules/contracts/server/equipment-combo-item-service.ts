import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { ComboMemberInput, CreatedComboEquipment } from '../combo-types';
import { createCatalogEquipment } from './combo-catalog-equipment-service';
import { createCatalogRequestEquipment } from './combo-equipment-request-service';
import { createThirdPartyEquipment } from './combo-third-party-equipment-service';

/**
 * Roteia a criação de um item de equipamento da personalização para o sub-domínio
 * correto: estoque homologado, solicitação de remessa ou equipamento de terceiros.
 */
export async function createComboEquipmentEntry(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentComboId: string,
  input: ComboMemberInput,
  now: Date,
): Promise<CreatedComboEquipment> {
  if (input.kind === 'catalog') {
    return createCatalogEquipment(tx, session, consumerAccountId, equipmentComboId, input, now);
  }
  if (input.kind === 'catalogRequest') {
    return createCatalogRequestEquipment(tx, session, consumerAccountId, equipmentComboId, input, now);
  }
  return createThirdPartyEquipment(tx, session, consumerAccountId, equipmentComboId, input, now);
}
