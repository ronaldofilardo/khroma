import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { resolveEquipmentRequestDestination } from '../domain/request-rules';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentRequestCreated } from './equipment-request-notifications';

const OPEN_STATUSES = ['PENDENTE', 'ENCAMINHADO_SUPORTE'] as const;

type BatchAssetRow = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly productId: string | null;
  readonly isThirdPartyHardware: boolean;
  readonly serialNumber: string | null;
  readonly replacedByItemId: string | null;
  readonly product: { readonly isHardware: boolean; readonly active: boolean; readonly deletedAt: Date | null } | null;
};

function assertEligibleBatchAssets(
  assets: readonly BatchAssetRow[],
  expectedCount: number,
  openContractItemIds: ReadonlySet<string>,
): void {
  if (assets.length !== expectedCount) {
    throw new NotFoundError('Um ou mais ativos selecionados não foram encontrados.');
  }
  for (const asset of assets) {
    const valid = Boolean(!asset.isThirdPartyHardware && asset.productId && asset.product?.isHardware && asset.product.active && asset.product.deletedAt === null);
    if (!valid) throw new ValidationError('Apenas equipamentos homologados ativos podem ser solicitados em remessa.');
    if (asset.serialNumber !== null) throw new ConflictError('Um ou mais equipamentos selecionados já possuem número de série vinculado.');
    if (asset.replacedByItemId !== null) throw new ConflictError('Equipamentos já substituídos não podem solicitar remessa.');
    if (openContractItemIds.has(asset.id)) throw new ConflictError('Um ou mais equipamentos selecionados já possuem solicitação de remessa em aberto.');
  }
}

/** Cria 1 pedido de remessa por equipamento selecionado do kit em transação atômica. */
export async function requestEquipmentForAssetsBatch(
  session: Session,
  input: { readonly itemIds: readonly string[]; readonly notes?: string },
) {
  assertAuthorized(session, 'equipment:request');
  const uniqueIds = [...new Set(input.itemIds.map((entry) => entry.trim()).filter(Boolean))];
  if (uniqueIds.length === 0) throw new ValidationError('Selecione ao menos um equipamento para solicitar.');
  if (uniqueIds.length > 20) throw new ValidationError('Solicite no máximo 20 equipamentos por envio.');

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const assets = await tx.contractItem.findMany({
      where: { id: { in: uniqueIds }, organizationId: session.organizationId, deletedAt: null },
      select: {
        id: true, consumerAccountId: true, productId: true, isThirdPartyHardware: true,
        serialNumber: true, replacedByItemId: true, product: { select: { isHardware: true, active: true, deletedAt: true } },
      },
    });
    const openRows = await tx.equipmentRequest.findMany({
      where: { requesterOrgId: session.organizationId, status: { in: [...OPEN_STATUSES] }, contractItemId: { in: uniqueIds }, deletedAt: null },
      select: { contractItemId: true },
    });
    const openIds = new Set(openRows.map((row) => row.contractItemId).filter((id): id is string => Boolean(id)));
    assertEligibleBatchAssets(assets, uniqueIds.length, openIds);

    const org = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { id: true, managerId: true, manager: { select: { id: true, name: true, isDistributor: true } } },
    });
    if (!org) throw new NotFoundError('Organização solicitante não encontrada.');
    const routing = resolveEquipmentRequestDestination(org);
    const trimmedNotes = input.notes?.trim() || null;

    const created = await tx.equipmentRequest.createManyAndReturn({
      data: assets.map((asset) => ({
        requesterOrgId: session.organizationId,
        destination: routing.destination,
        targetOrgId: routing.targetOrgId,
        productId: asset.productId!,
        quantity: 1,
        consumerAccountId: asset.consumerAccountId,
        contractItemId: asset.id,
        notes: trimmedNotes,
        createdBy: session.userId,
      })),
      select: { id: true, requestCode: true, contractItemId: true, destination: true },
    });

    const accountIds = [...new Set(assets.map((asset) => asset.consumerAccountId))];
    for (const accountId of accountIds) {
      await lockAccountCommercialTermsOnCommitment(tx, session, accountId, 'EQUIPMENT_REQUEST');
    }

    await recordEquipmentAudit(tx, session, {
      action: 'CREATE_BATCH_ASSET_EQUIPMENT_REQUESTS', entityType: 'EquipmentRequest', entityId: created[0]!.id,
      after: { count: created.length, requestCodes: created.map((req) => req.requestCode), contractItemIds: uniqueIds },
    });
    await notifyEquipmentRequestCreated(tx, {
      requestId: created[0]!.id, requestCode: created[0]!.requestCode,
      destination: routing.destination, targetOrgId: routing.targetOrgId,
      quantity: created.length, actorId: session.userId,
      requesterOrgId: session.organizationId, gestorOrgId: org.managerId,
    });
    return { count: created.length, requests: created };
  });
}
