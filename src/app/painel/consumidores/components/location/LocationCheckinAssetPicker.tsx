'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import { LocationCheckinQrScanner } from './LocationCheckinQrScanner';

export function LocationCheckinAssetPicker({
  hardwareAssets,
  proofMethod,
  onChangeProofMethod,
  batchBlocked,
  selectedIds,
  onToggleAsset,
  onMatchSerial,
  targetPointId,
  relocationReasons,
  onChangeRelocationReason,
}: {
  readonly hardwareAssets: readonly AssetDto[];
  readonly proofMethod: 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST';
  readonly onChangeProofMethod: (method: 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST') => void;
  readonly batchBlocked: boolean;
  readonly selectedIds: readonly string[];
  readonly onToggleAsset: (assetId: string) => void;
  readonly onMatchSerial: (code: string, method: 'QR_CODE' | 'SERIAL_MANUAL') => void;
  readonly targetPointId: string;
  readonly relocationReasons: Readonly<Record<string, string>>;
  readonly onChangeRelocationReason: (assetId: string, reason: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Método de prova do equipamento">
        {(['QR_CODE', 'SERIAL_MANUAL', 'BATCH_LIST'] as const).map((method) => (
          <button
            key={method}
            type="button"
            role="tab"
            aria-selected={proofMethod === method}
            disabled={method === 'BATCH_LIST' && batchBlocked}
            onClick={() => onChangeProofMethod(method)}
            className={
              proofMethod === method
                ? 'rounded border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]'
                : 'rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1 text-xs text-[var(--text-secondary)] disabled:opacity-40'
            }
          >
            {method === 'QR_CODE' ? 'QR Code' : method === 'SERIAL_MANUAL' ? 'Digitar S/N' : 'Em lote'}
          </button>
        ))}
      </div>
      {batchBlocked && (
        <p className="text-[11px] text-[var(--status-pending-text)]">
          Modo em lote bloqueado (ponto interno com GPS fraco ou sem sinal). Use QR ou S/N.
        </p>
      )}
      {proofMethod !== 'BATCH_LIST' && (
        <LocationCheckinQrScanner proofMode={proofMethod} onCodeDetected={onMatchSerial} />
      )}
      <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded border border-[var(--border-default)] p-2">
        {hardwareAssets.map((asset) => {
          const checked = selectedIds.includes(asset.id);
          const prevPointId = asset.locationSummary?.pointId ?? null;
          const isRelocation = checked && prevPointId !== null && Boolean(targetPointId) && prevPointId !== targetPointId;
          return (
            <div key={asset.id} className="flex flex-col gap-1 rounded bg-[var(--surface-subtle)] p-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={checked} onChange={() => onToggleAsset(asset.id)} />
                <span className="font-medium text-[var(--text-primary)]">{asset.description}</span>
                {asset.serialNumber && <span className="font-mono text-[10px] text-[var(--text-muted)]">{asset.serialNumber}</span>}
              </label>
              {isRelocation && (
                <input
                  value={relocationReasons[asset.id] ?? ''}
                  onChange={(ev) => onChangeRelocationReason(asset.id, ev.target.value)}
                  placeholder="Motivo da relocação deste equipamento (mín. 5 chars)"
                  className="rounded border border-[var(--status-pending-border)] bg-[var(--surface-card)] px-2 py-1 text-[11px]"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
