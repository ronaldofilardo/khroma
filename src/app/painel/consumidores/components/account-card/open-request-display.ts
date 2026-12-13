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
      badgeClass: 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
    };
  }
  return {
    label: 'Aguardando atendimento',
    badgeClass: 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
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
