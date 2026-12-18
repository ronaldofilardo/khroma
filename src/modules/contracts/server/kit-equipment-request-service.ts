import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { KitMemberInput, CreatedKitEquipment } from '../kit-types';
import type { KitBatchContext } from './kit-batch-preload';

/**
 * Cria o item de equipamento Khroma sem S/N (aguardando remessa) dentro do kit.
 * Nasce DESLIGADO e só pode ser ativado após o recebimento e vínculo do S/N.
 */
export async function createCatalogRequestEquipment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  equipmentKitId: string,
  input: Extract<KitMemberInput, { kind: 'catalogRequest' }>,
  now: Date,
  batchContext?: KitBatchContext | null,
): Promise<CreatedKitEquipment> {
  const product = batchContext
    ? (batchContext.productsById.get(input.productId) ?? null)
    : await tx.product.findFirst({
        where: { id: input.productId, active: true, deletedAt: null },
        select: { id: true, code: true, isHardware: true },
      });
  if (!product?.isHardware || product.code === CRM_APP_SERVICE_CODE) {
    throw new NotFoundError('Equipamento homologado não encontrado.');
  }

  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      equipmentKitId,
      description: input.description,
      serialNumber: null,
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
      enabledAt: null,
      disabledAt: now,
    },
  });

  return { id: asset.id, productId: product.id, productCode: product.code, status: 'DESLIGADO' };
}

/** Expande membros `catalogRequest` com `quantity > 1` em ativos individuais enumerados. */
export function expandKitMembers(members: readonly KitMemberInput[]): KitMemberInput[] {
  const expanded: KitMemberInput[] = [];
  for (const member of members) {
    if (member.kind !== 'catalogRequest' || member.quantity <= 1) {
      expanded.push(member);
      continue;
    }
    for (let idx = 1; idx <= member.quantity; idx += 1) {
      expanded.push({ ...member, quantity: 1, description: `${member.description.slice(0, 194)} #${idx}`.slice(0, 200) });
    }
  }
  if (expanded.length > 20) {
    throw new ValidationError('O kit pode conter no máximo 20 equipamentos no total.', {
      items: ['Limite máximo de 20 equipamentos por kit.'],
    });
  }
  return expanded;
}
