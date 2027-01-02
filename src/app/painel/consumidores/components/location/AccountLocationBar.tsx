'use client';

import { useCallback, useEffect, useState } from 'react';
import { listOfflineCheckins } from '@/modules/locations/client/offline-checkin-queue';
import { syncOfflineCheckins } from '@/modules/locations/client/offline-checkin-sync';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { recordCheckinAction } from '@/app/painel/consumidores/location-actions';
import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';
import { useAccountLocation } from './AccountLocationContext';
import { LocationStatusText } from './LocationStatusText';

export function AccountLocationBar(props: {
  readonly consumerAccountId: string;
  readonly items: readonly AssetDto[];
  readonly locations: readonly InstallationLocationDto[];
  readonly policy: GeolocationPolicyValues;
  readonly canCheckin: boolean;
  readonly pendingReceivedCount?: number;
  readonly canManage?: boolean;
}) {
  const locationCtx = useAccountLocation();
  const [offlineCount, setOfflineCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const hardwareAssets = props.items.filter((entry) => entry.isHardware && entry.replacedByItemId === null);
  const locatedCount = hardwareAssets.filter((entry) => Boolean(entry.locationSummary && (entry.locationSummary.locationName || entry.locationSummary.latitude !== null))).length;
  const pendingCount = hardwareAssets.length - locatedCount;
  const unanchoredLocations = props.locations.filter((loc) => loc.latitude === null || loc.longitude === null);
  const showAnchorWarning = unanchoredLocations.length > 0 && hardwareAssets.some((entry) => entry.activationStatus === 'ATIVO');
  const notice = syncNotice ?? locationCtx?.lastNotice ?? null;

  const refreshQueue = useCallback(async () => {
    const rows = await listOfflineCheckins();
    setOfflineCount(rows.filter((row) => row.payload.consumerAccountId === props.consumerAccountId).length);
  }, [props.consumerAccountId]);

  const runSync = useCallback(async () => {
    setSyncing(true);
    const result = await syncOfflineCheckins({
      maxHours: props.policy.offlineQueueMaxHours,
      submit: async (payload) => { const res = await recordCheckinAction(payload); return res.ok ? { ok: true } : { ok: false, error: res.error }; },
    });
    setSyncing(false);
    await refreshQueue();
    if (result.syncedCount > 0 || result.expiredCount > 0 || result.failedCount > 0) {
      setSyncNotice(`Sincronizados: ${result.syncedCount} · Expirados: ${result.expiredCount} · Pendentes: ${result.remainingCount}`);
    }
  }, [props.policy.offlineQueueMaxHours, refreshQueue]);

  useEffect(() => {
    void refreshQueue();
    const onOnline = () => void runSync();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refreshQueue, runSync]);

  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">Geolocalização</span>
          <span>{props.locations.length} local(is)</span>
          <LocationStatusText
            hardwareCount={hardwareAssets.length}
            locatedCount={locatedCount}
            pendingCount={pendingCount}
            pendingReceivedCount={props.pendingReceivedCount ?? 0}
            canManage={Boolean(props.canManage)}
          />
        </div>
        {props.canCheckin && locationCtx && (
          <button
            type="button"
            disabled={hardwareAssets.length === 0}
            title={hardwareAssets.length === 0 ? 'Vincule ao menos um equipamento à conta antes de registrar a localização' : undefined}
            onClick={() => locationCtx.openCheckin({ kind: pendingCount > 0 ? 'REGISTER' : 'VALIDATE' })}
            className="rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {hardwareAssets.length === 0 || pendingCount > 0 ? 'Registrar localização' : 'Validar localização'}
          </button>
        )}
      </div>
      {offlineCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-1.5 text-xs text-[var(--status-pending-text)]">
          <span>{offlineCount} check-in(s) salvo(s) offline aguardando sincronização.</span>
          <button type="button" disabled={syncing} onClick={() => void runSync()} className="font-semibold underline disabled:opacity-50">{syncing ? 'Sincronizando...' : 'Sincronizar agora'}</button>
        </div>
      )}
      {showAnchorWarning && (
        <div role="status" className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-1.5 text-xs text-[var(--status-pending-text)]">
          Há {unanchoredLocations.length} local(is) com equipamento ativo sem âncora GPS cadastrada. Registre o GPS na entrada/fachada para concluir o georreferenciamento.
        </div>
      )}
      {notice && <p className="text-xs text-[var(--status-info-text)]">{notice}</p>}
    </div>
  );
}
