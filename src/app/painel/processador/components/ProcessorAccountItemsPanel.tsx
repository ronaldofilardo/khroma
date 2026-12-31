'use client';

import type { ProcessorAccountAssetDto } from '@/modules/equipment/server/processor-signal-read';

type Props = { readonly assets: readonly ProcessorAccountAssetDto[] };

const ACTIVATION_LABELS: Readonly<Record<string, string>> = {
  ATIVO: 'Ativo (pago)',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  AGUARDANDO_LOCALIZACAO: 'Aguardando GPS',
  BLOQUEADO: 'Bloqueado',
  DESATIVADO: 'Desativado',
};

export function ProcessorAccountItemsPanel({ assets }: Props) {
  if (assets.length === 0) {
    return (
      <p className="text-xs text-[var(--color-text-secondary)]">
        Nenhum equipamento ou serviço ligado nesta conta.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {assets.map((asset) => (
        <div
          key={asset.id}
          className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-semibold text-[var(--color-text-primary)]">
              {asset.productCode}
            </span>
            <span className="rounded bg-[var(--color-surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-secondary)]">
              {asset.isHardware ? (asset.isThirdPartyHardware ? 'Terceiro' : 'Hardware Khroma') : 'Serviço'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[var(--color-text-primary)]">{asset.productName}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {asset.serialNumber && (
              <span className="font-mono text-[var(--color-text-secondary)]">S/N: {asset.serialNumber}</span>
            )}
            <span className={`rounded px-1.5 py-0.5 font-medium ${asset.activationStatus === 'ATIVO' ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'}`}>
              {ACTIVATION_LABELS[asset.activationStatus] ?? asset.activationStatus}
            </span>
            {asset.needsSignalRelease && (
              <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 font-semibold text-[var(--status-info-text)]">
                Aguardando sinal
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
