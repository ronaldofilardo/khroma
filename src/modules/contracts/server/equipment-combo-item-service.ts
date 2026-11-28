import { randomUUID } from 'node:crypto';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { assertHardwareSerialAvailable } from './contracts-service';
import type { ComboEquipmentInput } from '../combo-types';

type CreatedComboEquipment = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly status: 'LIGADO' | 'DESLIGADO';
};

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

async function createCatalogEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentComboId: string,
  input: Extract<ComboEquipmentInput, { kind: 'catalog' }>,
  now: Date,
): Promise<CreatedComboEquipment> {
  const product = await tx.product.findFirst({
    where: { id: input.productId, active: true, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  if (!product?.isHardware || product.code === CRM_APP_SERVICE_CODE) {
    throw new NotFoundError('Equipamento homologado não encontrado.');
  }

  await assertHardwareSerialAvailable(tx, product, input.serialNumber, session.organizationId);
  const price = findCurrentLicensePrice(product.licensePrices, now);
  if (input.status === 'LIGADO' && price === null) {
    throw new ValidationError(`O equipamento "${product.name}" não possui preço vigente.`);
  }

  await tx.equipmentInventory.updateMany({
    where: { serialNumber: input.serialNumber, assignedOrgId: session.organizationId },
    data: { currentConsumerAccountId: consumerAccountId, status: 'INSTALADO', installedAt: now },
  });

  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      equipmentComboId,
      description: input.description,
      serialNumber: input.serialNumber,
      status: input.status,
      enabledAt: input.status === 'LIGADO' ? now : null,
      disabledAt: input.status === 'LIGADO' ? null : now,
    },
  });

  return { id: asset.id, productId: product.id, productCode: product.code, status: input.status };
}

async function createThirdPartyEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentComboId: string,
  input: Extract<ComboEquipmentInput, { kind: 'thirdParty' }>,
  now: Date,
): Promise<CreatedComboEquipment> {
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
      equipmentComboId,
      description: `${input.installationLocation} — ${input.name} [Aguardando Homologação Suporte]`,
      serialNumber: input.serialNumber?.trim() || null,
      status: 'DESLIGADO',
      disabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode, status: 'DESLIGADO' };
}
