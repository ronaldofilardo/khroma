import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { checkHardwareServiceCompatibility } from '@/modules/contracts/domain/contract-hardware-services-rules';

/** Serviços avulsos exigem equipamento físico já instalado na conta. */
export async function assertAccountHasEquipmentForStandaloneService(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean },
  parentItemId: string | undefined,
  accountId: string,
): Promise<void> {
  if (product.isHardware || parentItemId || !accountId) return;

  const hasEquipment = await tx.contractItem.findFirst({
    where: {
      consumerAccountId: accountId,
      parentItemId: null,
      deletedAt: null,
      product: { is: { isHardware: true, active: true, deletedAt: null } },
    },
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

  const allowedLinks = await tx.productServiceLink.findMany({
    where: { hardwareId: product.id },
    select: { serviceId: true },
  });
  const allowedServiceIds = allowedLinks.map((link) => link.serviceId);
  const check = checkHardwareServiceCompatibility(allowedServiceIds, serviceIds);
  if (!check.isValid) {
    throw new ValidationError(
      'Um ou mais serviços selecionados não pertencem ao cardápio homologado pelo Suporte para este equipamento.',
      { serviceIds: ['Serviço não homologado no cardápio deste equipamento.'] },
    );
  }
}

export async function assertParentItemValid(
  tx: TenantTransaction,
  product: { readonly id: string; readonly name: string },
  parentItemId: string | undefined,
  accountId: string,
  desiredStatus: 'LIGADO' | 'DESLIGADO',
): Promise<void> {
  if (!parentItemId) return;

  const parent = await tx.contractItem.findFirst({
    where: { id: parentItemId, consumerAccountId: accountId },
    select: {
      id: true,
      productId: true,
      status: true,
      product: { select: { isHardware: true, active: true } },
    },
  });
  if (parent === null) {
    throw new ValidationError('Equipamento pai selecionado não encontrado nesta conta.');
  }
  if (desiredStatus === 'LIGADO' && (parent.status !== 'LIGADO' || !parent.product.active)) {
    throw new ValidationError('Ative primeiro o equipamento associado a este serviço.', {
      parentItemId: ['O serviço só pode ser ativado com o equipamento pai ativo e aprovado.'],
    });
  }

  if (parent.product?.isHardware) {
    const link = await tx.productServiceLink.findFirst({
      where: { hardwareId: parent.productId, serviceId: product.id },
      select: { id: true },
    });
    if (link === null) {
      throw new ValidationError(
        `O serviço "${product.name}" não está homologado no cardápio do equipamento pai selecionado.`,
        { productId: ['Serviço não homologado no cardápio do equipamento pai.'] },
      );
    }
  }

  const duplicateChild = await tx.contractItem.findFirst({
    where: { parentItemId: parent.id, productId: product.id, deletedAt: null },
    select: { id: true },
  });
  if (duplicateChild !== null) {
    throw new ValidationError(
      `O serviço "${product.name}" já está associado a este equipamento nesta conta.`,
      { productId: ['Serviço já vinculado a este equipamento.'] },
    );
  }
}
