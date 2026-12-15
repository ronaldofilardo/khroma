import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { resolveEquipmentRequestDestination } from '@/modules/equipment/domain/request-rules';
import { emitComodatoChargeInTx } from '@/modules/billing/server/comodato-charge-service';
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
      organizationId: session.organizationId, consumerAccountId, productId: product.id,
      equipmentKitId, description: input.description, serialNumber: null,
      status: 'DESLIGADO', activationStatus: 'DESATIVADO', enabledAt: null, disabledAt: now,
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

/** Ativo fora do estoque criado no kit, pronto para gerar seu pedido de remessa. */
export type KitRequestAsset = {
  readonly assetId: string;
  readonly productId: string;
};

/**
 * Cria 1 `EquipmentRequest` por ativo fora do estoque (quantity 1), direcionado
 * ao Distribuidor ou Suporte Central. Cada pedido carrega o `contractItemId` do
 * ativo para permitir o auto-vínculo do S/N no recebimento.
 */
export async function createEquipmentRequestsForKitAssets(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  kitName: string,
  assets: readonly KitRequestAsset[],
): Promise<number> {
  if (assets.length === 0) return 0;

  const org = await tx.organization.findUnique({
    where: { id: session.organizationId },
    select: { id: true, managerId: true, manager: { select: { id: true, name: true, isDistributor: true } } },
  });
  if (!org) throw new NotFoundError('Organização solicitante não encontrada.');

  const routing = resolveEquipmentRequestDestination(org);
  const rows = assets.map((asset) => ({
    requesterOrgId: session.organizationId, destination: routing.destination, targetOrgId: routing.targetOrgId,
    productId: asset.productId, quantity: 1, consumerAccountId, contractItemId: asset.assetId,
    notes: `Solicitação do kit "${kitName}"`, createdBy: session.userId,
  }));
  if (typeof tx.equipmentRequest.createMany === 'function') {
    await tx.equipmentRequest.createMany({ data: rows });
    if (typeof tx.comodatoCharge?.create === 'function') {
      const createdReqs = await tx.equipmentRequest.findMany({
        where: { contractItemId: { in: assets.map((entry) => entry.assetId) }, requesterOrgId: session.organizationId },
        select: { id: true, productId: true },
      });
      for (const req of createdReqs) {
        await emitComodatoChargeInTx(tx, { payerOrgId: session.organizationId, managerId: org.managerId, equipmentRequestId: req.id, productId: req.productId, quantity: 1, actorId: session.userId });
      }
    }
    return assets.length;
  }
  for (const row of rows) {
    const created = await tx.equipmentRequest.create({ data: row });
    if (created?.id) {
      await emitComodatoChargeInTx(tx, { payerOrgId: session.organizationId, managerId: org.managerId, equipmentRequestId: created.id, productId: row.productId, quantity: 1, actorId: session.userId });
    }
  }

  return assets.length;
}
