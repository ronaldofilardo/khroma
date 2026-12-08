import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { KitEquipmentInput, CreatedKitEquipment } from '../kit-types';
import { buildHomologationProductCode } from './non-khroma-product-code';

/** Registra o equipamento Não Khroma no kit apenas com os dados técnicos, sem atendimento do Suporte ou Gestor. */
export async function createThirdPartyEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: Extract<KitEquipmentInput, { kind: 'thirdParty' }>,
  now: Date,
): Promise<CreatedKitEquipment> {
  const productCode = await buildHomologationProductCode(tx, input.manufacturer, undefined);
  const product = await tx.product.create({
    data: {
      code: productCode,
      name: `${input.name} (${input.manufacturer})`,
      description: `Equipamento próprio do cliente (${input.manufacturer}).`,
      active: true,
      isHardware: true,
      hasComodato: false,
      comodatoMonths: null,
    },
  });
  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      equipmentKitId: equipmentKitId,
      description: `${input.installationLocation} — ${input.name}`.slice(0, 200),
      serialNumber: input.serialNumber.trim(),
      status: 'LIGADO',
      activationStatus: 'ATIVO',
      enabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode, status: 'LIGADO' };
}
