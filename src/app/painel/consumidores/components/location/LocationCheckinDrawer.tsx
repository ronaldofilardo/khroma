'use client';

import { useEffect, useState } from 'react';
import { useGeolocationCapture } from '@/hooks/use-geolocation-capture';
import { enqueueOfflineCheckin } from '@/modules/locations/client/offline-checkin-queue';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { recordCheckinAction } from '@/app/painel/consumidores/location-actions';
import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';
import { buildCheckinPayload, isBatchProofBlocked } from './location-checkin-payload';
import { LocationCheckinAssetPicker } from './LocationCheckinAssetPicker';
import { LocationHierarchySelects } from './LocationHierarchySelects';
import { LocationPointForm } from './LocationPointForm';

function getInitialLocationState(locations: readonly InstallationLocationDto[], ids?: readonly string[], kind?: 'REGISTER' | 'VALIDATE') {
  return {
    locationId: locations[0]?.id ?? '',
    pointId: locations[0]?.points[0]?.id ?? '',
    kind: kind ?? 'REGISTER',
    proofMethod: ((ids?.length ?? 0) > 0 ? 'BATCH_LIST' : 'QR_CODE') as 'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST',
    selectedIds: [...(ids ?? [])],
  };
}

export function LocationCheckinDrawer(props: {
  readonly consumerAccountId: string; readonly hardwareAssets: readonly AssetDto[];
  readonly locations: readonly InstallationLocationDto[]; readonly policy: GeolocationPolicyValues;
  readonly canCreateLocation: boolean; readonly initialSelectedIds?: readonly string[];
  readonly initialKind?: 'REGISTER' | 'VALIDATE';
  readonly onClose: () => void; readonly onSaved: (message: string) => void;
}) {
  const defaults = getInitialLocationState(props.locations, props.initialSelectedIds, props.initialKind);
  const [locations, setLocations] = useState<InstallationLocationDto[]>([...props.locations]);
  const [locationId, setLocationId] = useState(defaults.locationId);
  const [subdivisionId, setSubdivisionId] = useState('');
  const [pointId, setPointId] = useState(defaults.pointId);
  const [createMode, setCreateMode] = useState<'location' | 'subdivision' | 'point' | null>(null);
  const [kind, setKind] = useState<'REGISTER' | 'VALIDATE'>(defaults.kind);
  const [proofMethod, setProofMethod] = useState<'QR_CODE' | 'SERIAL_MANUAL' | 'BATCH_LIST'>(defaults.proofMethod);
  const [noSignal, setNoSignal] = useState(false);
  const [reason, setReason] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(defaults.selectedIds);
  const [relocationReasons, setRelocationReasons] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const geo = useGeolocationCapture({ timeoutMs: 15000, targetAccuracyMeters: Math.min(15, props.policy.maxRegisterAccuracyMeters) });
  const captureGps = geo.capture;
  const batchBlocked = isBatchProofBlocked(locations, locationId, pointId, noSignal, geo.reading?.accuracyMeters, props.policy.maxRegisterAccuracyMeters);
  const effectiveProofMethod = batchBlocked && proofMethod === 'BATCH_LIST' ? 'QR_CODE' : proofMethod;

  useEffect(() => {
    captureGps();
  }, [captureGps]);

  function matchSerial(code: string, method: 'QR_CODE' | 'SERIAL_MANUAL') {
    const matched = props.hardwareAssets.find((asset) => asset.serialNumber?.trim().toLowerCase() === code.trim().toLowerCase());
    if (!matched) { setFeedback(`Nenhum equipamento deste cliente com S/N "${code}".`); return; }
    setProofMethod(method);
    setSelectedIds((prev) => (prev.includes(matched.id) ? prev : [...prev, matched.id]));
    setFeedback(`Equipamento ${matched.description} (${matched.serialNumber}) marcado.`);
  }

  async function submitCheckin() {
    setFeedback(null);
    if (!locationId || selectedIds.length === 0) { setFeedback('Selecione um local e ao menos um equipamento.'); return; }
    const payload = buildCheckinPayload({ consumerAccountId: props.consumerAccountId, locationId, pointId, kind, proofMethod: effectiveProofMethod, noSignal, reason, selectedIds, relocationReasons, reading: geo.reading });
    setSubmitting(true);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await enqueueOfflineCheckin(payload, payload.capturedAt);
      setSubmitting(false); props.onSaved('Sem internet: check-in salvo na fila offline.'); return;
    }
    const res = await recordCheckinAction(payload);
    setSubmitting(false);
    if (!res.ok) { setFeedback(res.error); return; }
    const closer = res.result.closerLocationWarning ? ` Próximo de "${res.result.closerLocationWarning.name}".` : '';
    props.onSaved(`Check-in concluído (${res.result.outcome}).${closer}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Registrar ou validar localização">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col gap-3 overflow-y-auto rounded-t-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 sm:rounded-[var(--radius-lg)]">
        <div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-[var(--text-primary)]">Check-in de Localização</h2><button type="button" onClick={props.onClose} aria-label="Fechar" className="text-xs text-[var(--text-muted)]">Fechar</button></div>
        <div className="flex gap-2">{(['REGISTER', 'VALIDATE'] as const).map((opt) => <button key={opt} type="button" onClick={() => setKind(opt)} className={kind === opt ? 'flex-1 rounded bg-[var(--action-primary)] py-1.5 text-xs font-semibold text-[var(--text-inverse)]' : 'flex-1 rounded border border-[var(--border-default)] py-1.5 text-xs'}>{opt === 'REGISTER' ? 'Registrar localização' : 'Validar localização'}</button>)}</div>
        <LocationHierarchySelects locations={locations} locationId={locationId} subdivisionId={subdivisionId} pointId={pointId} canCreateLocation={props.canCreateLocation} showCreateButtons={!createMode} onSelectLocation={(id) => { setLocationId(id); setSubdivisionId(''); setPointId(''); }} onSelectSubdivision={setSubdivisionId} onSelectPoint={setPointId} onStartCreate={setCreateMode} />
        {createMode && <LocationPointForm mode={createMode} consumerAccountId={props.consumerAccountId} locationId={locationId} subdivisionId={subdivisionId} defaultRadiusMeters={props.policy.defaultPointRadiusMeters} largeRadiusWarningMeters={props.policy.largeRadiusWarningMeters} onCancel={() => setCreateMode(null)} onCreatedLocation={(loc) => { setLocations((prev) => [...prev, loc]); setLocationId(loc.id); setCreateMode(null); }} onCreatedSubdivision={(sub) => { setLocations((prev) => prev.map((loc) => loc.id === locationId ? { ...loc, subdivisions: [...loc.subdivisions, sub] } : loc)); setSubdivisionId(sub.id); setCreateMode(null); }} onCreatedPoint={(pt) => { setLocations((prev) => prev.map((loc) => loc.id === locationId ? { ...loc, points: [...loc.points, pt] } : loc)); setPointId(pt.id); setCreateMode(null); }} />}
        <div className="flex flex-col gap-2 rounded border border-[var(--border-default)] bg-[var(--surface-subtle)] p-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2"><button type="button" disabled={noSignal || geo.capturing} onClick={geo.capture} className="rounded bg-[var(--action-primary)] px-3 py-1.5 font-semibold text-[var(--text-inverse)] disabled:opacity-50">{geo.capturing ? 'Buscando GPS...' : 'Capturar GPS do dispositivo'}</button>{geo.reading && <span className="font-mono text-[var(--text-secondary)]">{geo.reading.latitude.toFixed(5)}, {geo.reading.longitude.toFixed(5)} (±{Math.round(geo.reading.accuracyMeters)}m)</span>}</div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={noSignal} onChange={(ev) => { setNoSignal(ev.target.checked); if (ev.target.checked && proofMethod === 'BATCH_LIST') setProofMethod('QR_CODE'); }} />Sem sinal GPS (exige justificativa e QR/Série)</label>
          {geo.error && <p className="text-[var(--status-danger-text)]">{geo.error}</p>}
          <input value={reason} onChange={(ev) => setReason(ev.target.value)} placeholder="Justificativa (obrigatória sem sinal ou fora do raio)" className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5" />
        </div>
        <LocationCheckinAssetPicker hardwareAssets={props.hardwareAssets} proofMethod={effectiveProofMethod} onChangeProofMethod={setProofMethod} batchBlocked={batchBlocked} selectedIds={selectedIds} onToggleAsset={(id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((cur) => cur !== id) : [...prev, id]))} onMatchSerial={matchSerial} targetPointId={pointId} relocationReasons={relocationReasons} onChangeRelocationReason={(id, val) => setRelocationReasons((prev) => ({ ...prev, [id]: val }))} />
        {feedback && <p className="text-xs text-[var(--status-pending-text)]">{feedback}</p>}
        <button type="button" disabled={submitting} onClick={() => void submitCheckin()} className="rounded bg-[var(--action-primary)] py-2 text-xs font-semibold text-[var(--text-inverse)] disabled:opacity-50">{submitting ? 'Enviando...' : 'Confirmar check-in'}</button>
      </div>
    </div>
  );
}
