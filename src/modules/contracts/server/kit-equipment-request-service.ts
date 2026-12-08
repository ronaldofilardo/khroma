import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import {
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from '@/modules/equipment/domain/request-rules';
import type { KitMemberInput, CreatedKitEquipment } from '../kit-types';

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
): Promise<CreatedKitEquipment> {
  const product = await tx.product.findFirst({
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
      equipmentKitId: equipmentKitId,
      description: input.description,
      serialNumber: null,
      status: 'DESLIGADO',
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
  return expanded;
}

/**
 * Agrupa equipamentos Khroma fora do estoque por `productId` e cria 1
 * `EquipmentRequest` por modelo direcionado ao Distribuidor ou Suporte Central.
 */
export async function createGroupedEquipmentRequestsForKit(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  kitName: string,
  members: readonly KitMemberInput[],
): Promise<number> {
  const countsByProduct = new Map<string, number>();
  for (const member of members) {
    if (member.kind !== 'catalogRequest') continue;
    countsByProduct.set(member.productId, (countsByProduct.get(member.productId) ?? 0) + member.quantity);
  }
  if (countsByProduct.size === 0) return 0;

  const org = await tx.organization.findUnique({
    where: { id: session.organizationId },
    select: {
      id: true,
      managerId: true,
      manager: { select: { id: true, name: true, isDistributor: true } },
    },
  });
  if (!org) throw new NotFoundError('Organização solicitante não encontrada.');

  const routing = resolveEquipmentRequestDestination(org);
  for (const [productId, quantity] of countsByProduct.entries()) {
    const qtyCheck = validateEquipmentRequestInput(quantity);
    if (!qtyCheck.valid) {
      throw new ValidationError(qtyCheck.error ?? 'Quantidade solicitada inválida.');
    }
    await tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId,
        destination: routing.destination,
        targetOrgId: routing.targetOrgId,
        productId,
        quantity,
        consumerAccountId,
        notes: `Solicitação automática do kit "${kitName}"`,
        createdBy: session.userId,
      },
    });
  }

  return countsByProduct.size;
}
