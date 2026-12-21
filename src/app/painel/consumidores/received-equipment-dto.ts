import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';
import type { AssetDto } from './dto';

/** Resumo de um pedido de remessa em aberto associado ao ativo. */
export type OpenAssetRequestDto = {
  readonly id: string;
  readonly requestCode: string;
  readonly status: EquipmentRequestStatus;
  readonly createdAt: string;
};

export type PendingReceivedEquipmentDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly batchCode: string | null;
  readonly bundleComponentSerials: readonly string[];
  readonly requestCode: string | null;
  readonly targetContractItemId: string | null;
};

type RequestLink = {
  readonly requestCode: string;
  readonly consumerAccountId?: string | null;
  readonly contractItemId?: string | null;
  readonly originRequest?: {
    readonly consumerAccountId?: string | null;
    readonly contractItemId?: string | null;
  } | null;
};

type StockWithFulfillment = {
  readonly id: string;
  readonly serialNumber: string;
  readonly batch?: { readonly code: string } | null;
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly bundleComponents?: readonly { readonly serialNumber: string }[];
  readonly fulfillments?: readonly { readonly request?: RequestLink | null }[];
};

function resolveRequestMeta(req: RequestLink | null | undefined) {
  if (!req) return { targetAccountId: null, rawContractItemId: null, requestCode: null };
  const origin = req.originRequest;
  return {
    targetAccountId: req.consumerAccountId ?? origin?.consumerAccountId ?? null,
    rawContractItemId: req.contractItemId ?? origin?.contractItemId ?? null,
    requestCode: req.requestCode,
  };
}

function mapStockUnitToPending(
  unit: StockWithFulfillment,
  accountId: string,
  unlinkedAssetIds: ReadonlySet<string>,
): PendingReceivedEquipmentDto | null {
  const { targetAccountId, rawContractItemId, requestCode } = resolveRequestMeta(unit.fulfillments?.[0]?.request);
  if (targetAccountId !== accountId) return null;
  const targetContractItemId = rawContractItemId && unlinkedAssetIds.has(rawContractItemId) ? rawContractItemId : null;
  return {
    id: unit.id,
    serialNumber: unit.serialNumber,
    productId: unit.product.id,
    productCode: unit.product.code,
    productName: unit.product.name,
    batchCode: unit.batch ? unit.batch.code : null,
    bundleComponentSerials: unit.bundleComponents ? unit.bundleComponents.map((comp) => comp.serialNumber) : [],
    requestCode,
    targetContractItemId,
  };
}

/**
 * Filtra equipamentos em estoque consignado recebidos para uma conta específica
 * e identifica se já existe um ativo sem S/N na conta para evitar duplicação.
 */
export function extractPendingReceivedForAccount(
  availableStock: readonly StockWithFulfillment[],
  accountId: string,
  existingAssets: readonly Pick<AssetDto, 'id' | 'serialNumber' | 'replacedByItemId'>[],
): readonly PendingReceivedEquipmentDto[] {
  const unlinkedAssetIds = new Set(
    existingAssets
      .filter((entry) => entry.serialNumber === null && entry.replacedByItemId === null)
      .map((entry) => entry.id),
  );
  const result: PendingReceivedEquipmentDto[] = [];
  for (const unit of availableStock) {
    const mapped = mapStockUnitToPending(unit, accountId, unlinkedAssetIds);
    if (mapped) result.push(mapped);
  }
  return result;
}
