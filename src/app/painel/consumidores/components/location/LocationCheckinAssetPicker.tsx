'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import { hasAssetGps } from './location-checkin-defaults';
import { LocationCheckinQrScanner } from './LocationCheckinQrScanner';

const REGISTERED_BADGE = 'rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-active-text)]';
const PENDING_BADGE = 'rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-pending-text)]';

export function LocationCheckinAssetPicker({
  hardwareAssets,
  proofMethod,
  onChangeProofMethod,
  selectedId,
  savedByAsset,
  onSelectAsset,
  onMatchSerial,
  targetPointId,
  targetPointName,
  relocationReasons,
  onChangeRelocationReason,
}: {
  readonly hardwareAssets: readonly AssetDto[];
  readonly proofMethod: 'QR_CODE' | 'SERIAL_MANUAL';
  readonly onChangeProofMethod: (method: 'QR_CODE' | 'SERIAL_MANUAL') => void;
  readonly selectedId: string;
  readonly savedByAsset: Readonly<Record<string, boolean>>;
  readonly onSelectAsset: (assetId: string) => void;
  readonly onMatchSerial: (code: string, method: 'QR_CODE' | 'SERIAL_MANUAL') => void;
  readonly targetPointId: string | null;
  readonly targetPointName: string;
  readonly relocationReasons: Readonly<Record<string, string>>;
  readonly onChangeRelocationReason: (assetId: string, reason: string) => void;
}) {
  const needsExplicitChoice = hardwareAssets.length > 1 && !selectedId;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Método de identificação do equipamento">
        {(['QR_CODE', 'SERIAL_MANUAL'] as const).map((method) => (
          <button
            key={method}
            type="button"
            role="tab"
            aria-selected={proofMethod === method}
            onClick={() => onChangeProofMethod(method)}
            className={
              proofMethod === method
                ? 'rounded border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]'
                : 'rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1 text-xs text-[var(--text-secondary)]'
            }
          >
            {method === 'QR_CODE' ? 'QR Code' : 'Digitar S/N'}
          </button>
        ))}
      </div>
      <LocationCheckinQrScanner proofMode={proofMethod} onCodeDetected={onMatchSerial} />
      {needsExplicitChoice && (
        <p className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--status-pending-text)]">
          Selecione qual equipamento você está registrando/validando (1 por vez).
        </p>
      )}
      <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto rounded border border-[var(--border-default)] p-2">
        {hardwareAssets.length === 0 && (
          <p className="p-2 text-xs text-[var(--text-secondary)]">Nenhum equipamento vinculado a esta conta ainda. Vincule o equipamento abaixo no card do cliente antes de registrar a localização.</p>
        )}
        {hardwareAssets.map((asset) => {
          const checked = selectedId === asset.id;
          const isLocated = hasAssetGps(asset, savedByAsset);
          const prevPointId = asset.locationSummary?.pointId ?? null;
          const prevPointName = asset.locationSummary?.pointName?.trim().toLowerCase() ?? '';
          const nextPointName = targetPointName.trim().toLowerCase();
          const isDifferentPoint = targetPointId ? prevPointId !== targetPointId : Boolean(nextPointName) && prevPointName !== nextPointName;
          const isRelocation = checked && prevPointId !== null && isDifferentPoint;
          return (
            <div key={asset.id} className="flex flex-col gap-1 rounded bg-[var(--surface-subtle)] p-2 text-xs">
              <label className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <input type="radio" name="checkin-target-asset" checked={checked} onChange={() => onSelectAsset(asset.id)} />
                  <span className="font-medium text-[var(--text-primary)]">{asset.description}</span>
                  {asset.serialNumber && <span className="font-mono text-[10px] text-[var(--text-muted)]">{asset.serialNumber}</span>}
                </span>
                <span className={isLocated ? REGISTERED_BADGE : PENDING_BADGE}>{isLocated ? 'GPS registrado' : 'Sem GPS'}</span>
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
