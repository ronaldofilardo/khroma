import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { KitMemberInput, CreatedKitEquipment } from '../kit-types';
import { createCatalogEquipment } from './kit-catalog-equipment-service';
import { createCatalogRequestEquipment } from './kit-equipment-request-service';
import { createThirdPartyEquipment } from './kit-third-party-equipment-service';

/**
 * Roteia a criação de um item de equipamento do kit para o sub-domínio
 * correto: estoque homologado, solicitação de remessa ou equipamento de terceiros.
 */
export async function createKitEquipmentEntry(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: KitMemberInput,
  now: Date,
): Promise<CreatedKitEquipment> {
  if (input.kind === 'catalog') {
    return createCatalogEquipment(tx, session, consumerAccountId, equipmentKitId, input, now);
  }
  if (input.kind === 'catalogRequest') {
    return createCatalogRequestEquipment(tx, session, consumerAccountId, equipmentKitId, input, now);
  }
  return createThirdPartyEquipment(tx, session, consumerAccountId, equipmentKitId, input, now);
}
