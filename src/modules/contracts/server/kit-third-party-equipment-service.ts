import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { KitEquipmentInput, CreatedKitEquipment } from '../kit-types';

/** Registra o equipamento Não Khroma diretamente no cliente (sem criar item em products). */
export async function createThirdPartyEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: Extract<KitEquipmentInput, { kind: 'thirdParty' }>,
  now: Date,
): Promise<CreatedKitEquipment> {
  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: null,
      isThirdPartyHardware: true,
      thirdPartyName: input.name,
      thirdPartyManufacturer: input.manufacturer,
      equipmentKitId,
      description: `${input.installationLocation} — ${input.name}`.slice(0, 200),
      serialNumber: input.serialNumber.trim(),
      status: 'LIGADO',
      activationStatus: 'ATIVO',
      enabledAt: now,
    },
  });

  return { id: asset.id, productId: null, productCode: null, status: 'LIGADO' };
}
