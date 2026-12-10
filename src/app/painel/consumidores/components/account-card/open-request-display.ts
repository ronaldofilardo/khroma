import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';
import type { AssetDto, OpenAssetRequestDto } from '@/app/painel/consumidores/dto';

export type OpenRequestDisplay = {
  readonly label: string;
  readonly badgeClass: string;
};

export function getOpenRequestDisplay(status: EquipmentRequestStatus): OpenRequestDisplay {
  if (status === 'ENCAMINHADO_SUPORTE') {
    return {
      label: 'Encaminhado ao Suporte',
      badgeClass: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
    };
  }
  return {
    label: 'Aguardando atendimento',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  };
}

export function collectUniqueOpenRequests(assets: readonly AssetDto[]): {
  readonly assetCount: number;
  readonly requests: readonly OpenAssetRequestDto[];
} {
  const byId = new Map<string, OpenAssetRequestDto>();
  let assetCount = 0;

  for (const asset of assets) {
    if (!asset.openRequest) continue;
    assetCount += 1;
    if (!byId.has(asset.openRequest.id)) {
      byId.set(asset.openRequest.id, asset.openRequest);
    }
  }

  return { assetCount, requests: Array.from(byId.values()) };
}

export function buildEquipmentRequestHref(requestCode?: string): string {
  if (!requestCode) return '/painel/equipamentos?tab=solicitacoes';
  return `/painel/equipamentos?tab=solicitacoes&requestCode=${encodeURIComponent(requestCode)}`;
}
