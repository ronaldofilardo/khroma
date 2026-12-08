import type { TenantTransaction } from '@/server/tenant-transaction';
import type { DetectedReceiptLink } from '../domain/receipt-link';

/** Candidato interno com os campos necessários para efetivar o vínculo. */
export type ReceiptLinkCandidate = DetectedReceiptLink & {
  readonly productId: string;
  readonly consumerAccountId: string;
};

type RequestSnapshot = {
  readonly contractItemId: string;
  readonly consumerAccountId: string;
};

/**
 * Localiza, para cada serial recebido no estoque consignado, o ativo que o
 * pedido de remessa indicava. Só cobre pedidos com `contractItemId` preenchido;
 * pedidos genéricos (legado) seguem o vínculo manual.
 */
export async function findReceiptLinkCandidates(
  tx: TenantTransaction,
  organizationId: string,
  serialNumbers: readonly string[],
): Promise<readonly ReceiptLinkCandidate[]> {
  const inventory = await tx.equipmentInventory.findMany({
    where: {
      serialNumber: { in: [...serialNumbers] },
      assignedOrgId: organizationId,
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    },
    select: { id: true, serialNumber: true, productId: true },
  });
  if (inventory.length === 0) return [];

  const inventoryIds = inventory.map((record) => record.id);
  const fulfillments = await tx.equipmentRequestFulfillment.findMany({
    where: { inventoryId: { in: inventoryIds }, request: { contractItemId: { not: null } } },
    orderBy: { dispatchedAt: 'desc' },
    select: {
      inventoryId: true,
      request: { select: { contractItemId: true, consumerAccountId: true } },
    },
  });

  const requestByInventory = new Map<string, RequestSnapshot>();
  for (const fulfillment of fulfillments) {
    const request = fulfillment.request;
    if (request.contractItemId === null || request.consumerAccountId === null) continue;
    if (!requestByInventory.has(fulfillment.inventoryId)) {
      requestByInventory.set(fulfillment.inventoryId, {
        contractItemId: request.contractItemId,
        consumerAccountId: request.consumerAccountId,
      });
    }
  }

  const itemIds = [...new Set([...requestByInventory.values()].map((request) => request.contractItemId))];
  if (itemIds.length === 0) return [];

  const assets = await tx.contractItem.findMany({
    where: {
      id: { in: itemIds },
      organizationId,
      deletedAt: null,
      serialNumber: null,
      replacedByItemId: null,
    },
    select: {
      id: true,
      description: true,
      consumerAccountId: true,
      productId: true,
      product: { select: { code: true, name: true } },
      consumerAccount: { select: { id: true, name: true } },
    },
  });
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));

  const candidates: ReceiptLinkCandidate[] = [];
  for (const record of inventory) {
    const request = requestByInventory.get(record.id);
    if (request === undefined) continue;
    const asset = assetById.get(request.contractItemId);
    if (asset === undefined) continue;
    if (asset.productId !== record.productId) continue;
    if (asset.consumerAccountId !== request.consumerAccountId) continue;
    candidates.push({
      serialNumber: record.serialNumber,
      itemId: asset.id,
      itemDescription: asset.description,
      productLabel: `${asset.product.code} — ${asset.product.name}`,
      accountId: asset.consumerAccount.id,
      accountName: asset.consumerAccount.name,
      productId: asset.productId,
      consumerAccountId: asset.consumerAccountId,
    });
  }
  return candidates;
}
