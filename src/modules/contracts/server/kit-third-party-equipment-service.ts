import { randomUUID } from 'node:crypto';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import type { KitEquipmentInput, CreatedKitEquipment } from '../kit-types';

/** Cria o item de equipamento de terceiros pendente de homologação no kit. */
export async function createThirdPartyEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: Extract<KitEquipmentInput, { kind: 'thirdParty' }>,
  now: Date,
): Promise<CreatedKitEquipment> {
  const proposedCode =
    input.suggestedCode?.trim() ||
    `EXT-${input.manufacturer.slice(0, 4)}-${randomUUID().slice(0, 4)}`;
  const sanitizedCode = proposedCode.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  if (sanitizedCode.length < 2) {
    throw new ValidationError('Informe um código válido para o equipamento de terceiros.');
  }
  const existing = await tx.product.findUnique({
    where: { code: sanitizedCode },
    select: { id: true },
  });
  const productCode = existing
    ? `${sanitizedCode.slice(0, 30)}-${randomUUID().slice(0, 4)}`.toUpperCase()
    : sanitizedCode;
  const product = await tx.product.create({
    data: {
      code: productCode,
      name: `${input.name} (${input.manufacturer})`,
      description: input.description?.trim() || `Equipamento de terceiros enviado para homologação. Fabricante: ${input.manufacturer}`,
      active: false,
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
      description: `${input.installationLocation} — ${input.name} [Aguardando Homologação Suporte]`.slice(0, 200),
      serialNumber: input.serialNumber?.trim() || null,
      status: 'DESLIGADO',
      disabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode, status: 'DESLIGADO' };
}
