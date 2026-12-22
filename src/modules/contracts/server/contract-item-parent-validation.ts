import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { checkHardwareServiceCompatibility } from '@/modules/contracts/domain/contract-hardware-services-rules';
import { isAppPersonalizationServiceCode } from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { assertParentCatalogMenu } from './contract-item-menu-validation';
import {
  assertAppPersonalizationRules,
  findKitSharedServiceDuplicate,
  findStandaloneServiceDuplicate,
} from './contract-item-duplicate-validation';

/** Serviços avulsos exigem equipamento na conta; KMS-0101 aceita qualquer hardware (inclusive Painel/Totem). */
export async function assertAccountHasEquipmentForStandaloneService(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean; readonly code?: string | null },
  parentItemId: string | undefined,
  accountId: string,
): Promise<void> {
  if (product.isHardware || parentItemId || !accountId) return;
  const allowAnyHardware = isAppPersonalizationServiceCode(product.code);
  const orScope = allowAnyHardware
    ? [{ isThirdPartyHardware: true }, { product: { is: { isHardware: true, active: true, deletedAt: null } } }]
    : [
        { isThirdPartyHardware: true },
        { product: { is: { isHardware: true, hasComodato: false, active: true, deletedAt: null } } },
        { product: { is: { isHardware: true, active: true, deletedAt: null, hardwareServiceLinks: { some: {} } } } },
      ];
  const hasEquipment = await tx.contractItem.findFirst({
    where: { consumerAccountId: accountId, parentItemId: null, deletedAt: null, OR: orScope },
    select: { id: true },
  });
  if (!hasEquipment) {
    throw new ValidationError(
      'Não é possível vincular serviços a um consumidor sem equipamentos físicos instalados.',
      { productId: ['Consumidor sem equipamentos instalados. Instale um equipamento antes de vincular serviços.'] },
    );
  }
}

/** Hardware só aceita serviços do cardápio homologado pelo Suporte. */
export async function assertHardwareCompatibleServices(
  tx: TenantTransaction,
  product: { readonly id: string; readonly isHardware: boolean },
  serviceIds?: readonly string[],
): Promise<void> {
  if (!product.isHardware || !serviceIds || serviceIds.length === 0) return;
  const allowedLinks = await tx.productServiceLink.findMany({ where: { hardwareId: product.id }, select: { serviceId: true } });
  const check = checkHardwareServiceCompatibility(allowedLinks.map((link) => link.serviceId), serviceIds);
  if (!check.isValid) {
    throw new ValidationError(
      'Um ou mais serviços selecionados não pertencem ao cardápio homologado pelo Suporte para este equipamento.',
      { serviceIds: ['Serviço não homologado no cardápio deste equipamento.'] },
    );
  }
}

export async function assertParentItemValid(
  tx: TenantTransaction,
  product: { readonly id: string; readonly code?: string | null; readonly name: string; readonly isHardware?: boolean },
  parentItemId: string | undefined,
  accountId: string,
): Promise<void> {
  await assertAppPersonalizationRules(tx, {
    consumerAccountId: accountId, service: product, parentItemId: parentItemId ?? null, equipmentKitId: null,
  });
  if (!parentItemId) {
    if (!product.isHardware && (await findStandaloneServiceDuplicate(tx, accountId, product.id))) {
      throw new ValidationError(`O serviço "${product.name}" já está contratado de forma avulsa nesta conta.`, { productId: ['Serviço avulso duplicado nesta conta.'] });
    }
    return;
  }
  const parent = await tx.contractItem.findFirst({
    where: { id: parentItemId, consumerAccountId: accountId, deletedAt: null },
    select: {
      id: true, productId: true, isThirdPartyHardware: true, thirdPartyCategory: true, equipmentKitId: true, status: true,
      product: { select: { isHardware: true, hardwareCategory: true, hasComodato: true, active: true } },
    },
  });
  if (parent === null) throw new ValidationError('Equipamento pai selecionado não encontrado nesta conta.');
  await assertParentCatalogMenu(tx, parent, product);
  if (await findKitSharedServiceDuplicate(tx, parent.equipmentKitId, product.id)) {
    throw new ValidationError(`O serviço "${product.name}" já está ativo como compartilhado neste kit.`, { productId: ['Serviço já incluso como compartilhado no kit.'] });
  }
  const duplicateChild = await tx.contractItem.findFirst({
    where: { parentItemId: parent.id, productId: product.id, deletedAt: null },
    select: { id: true },
  });
  if (duplicateChild !== null) {
    throw new ValidationError(`O serviço "${product.name}" já está associado a este equipamento nesta conta.`, { productId: ['Serviço já vinculado a este equipamento.'] });
  }
}
