import type { BaseAccountDto, OpenAssetRequestDto } from './dto';
import type { RawOpenRequest } from './raw-panel-types';

function toOpenRequestDto(request: RawOpenRequest): OpenAssetRequestDto {
  return {
    id: request.id,
    requestCode: request.requestCode,
    status: request.status as OpenAssetRequestDto['status'],
    createdAt: request.createdAt.toISOString(),
  };
}

/**
 * Mapeia pedidos em aberto para os ativos que aguardam remessa. Pedidos com
 * `contractItemId` cobrem o ativo exato; pedidos legados (sem vínculo) cobrem
 * os ativos do mesmo modelo/cliente na ordem, limitados à quantidade pedida.
 */
export function buildOpenRequestMap(
  accounts: readonly BaseAccountDto[],
  requests: readonly RawOpenRequest[],
): ReadonlyMap<string, OpenAssetRequestDto> {
  const map = new Map<string, OpenAssetRequestDto>();
  const legacy: RawOpenRequest[] = [];

  for (const request of requests) {
    if (request.contractItemId !== null) {
      map.set(request.contractItemId, toOpenRequestDto(request));
    } else if (request.consumerAccountId !== null) {
      legacy.push(request);
    }
  }

  for (const request of legacy) {
    let remaining = request.quantity;
    for (const account of accounts) {
      if (account.id !== request.consumerAccountId) continue;
      for (const asset of account.items) {
        if (remaining <= 0) break;
        if (asset.productId === null || asset.productId !== request.productId) continue;
        if (asset.serialNumber !== null || asset.replacedByItemId !== null) continue;
        if (map.has(asset.id)) continue;
        map.set(asset.id, toOpenRequestDto(request));
        remaining -= 1;
      }
    }
  }

  return map;
}
