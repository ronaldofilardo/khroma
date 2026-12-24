'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import { useGeolocationCapture } from '@/hooks/use-geolocation-capture';
import { enqueueOfflineCheckin } from '@/modules/locations/client/offline-checkin-queue';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { recordCheckinAction } from '@/app/painel/consumidores/location-actions';
import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';
import { buildSimulatedDevReading, computeCanValidate, formatCheckinSavedNotice, getCheckinValidationError, getInitialCheckinFields, hasAssetGps, listSuggestedLocationNames, resolveDisplayedCoords, resolveDrawerLocationState, resolveVisibleAssets } from './location-checkin-defaults';
import { buildCheckinPayload } from './location-checkin-payload';
import { LocationCheckinAssetPicker } from './LocationCheckinAssetPicker';
import { LocationCheckinGpsPanel } from './LocationCheckinGpsPanel';
import { LocationCheckinModeTabs } from './LocationCheckinModeTabs';
import { LocationHierarchySelects } from './LocationHierarchySelects';

export function LocationCheckinDrawer(props: {
  readonly consumerAccountId: string; readonly accountName?: string; readonly hardwareAssets: readonly AssetDto[];
  readonly locations: readonly InstallationLocationDto[]; readonly policy: GeolocationPolicyValues;
  readonly canCreateLocation: boolean; readonly initialSelectedIds?: readonly string[];
  readonly scopedAssetIds?: readonly string[]; readonly initialKind?: 'REGISTER' | 'VALIDATE';
  readonly onClose: () => void; readonly onProgressNotice?: (message: string) => void; readonly onSaved: (message: string) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalA11y({ isOpen: true, containerRef: dialogRef, onEscape: props.onClose });
  const visibleAssets = resolveVisibleAssets(props.hardwareAssets, props.scopedAssetIds, props.initialSelectedIds);
  const defaults = getInitialCheckinFields(visibleAssets, props.locations, props.accountName);
  const [locationName, setLocationName] = useState(defaults.locationName);
  const [subdivisionName, setSubdivisionName] = useState(defaults.subdivisionName);
  const [pointName, setPointName] = useState(defaults.pointName);
  const [isIndoor, setIsIndoor] = useState(false);
  const [kind, setKind] = useState<'REGISTER' | 'VALIDATE'>(props.initialKind ?? 'REGISTER');
  const [proofMethod, setProofMethod] = useState<'QR_CODE' | 'SERIAL_MANUAL'>(defaults.proofMethod);
  const [noSignal, setNoSignal] = useState(false);
  const [reason, setReason] = useState('');
  const [selectedId, setSelectedId] = useState(defaults.selectedId);
  const [savedByAsset, setSavedByAsset] = useState<Record<string, boolean>>({});
  const [devReading, setDevReading] = useState<ReturnType<typeof buildSimulatedDevReading> | null>(null);
  const [relocationReasons, setRelocationReasons] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const geo = useGeolocationCapture({ timeoutMs: 15000, targetAccuracyMeters: Math.min(15, props.policy.maxRegisterAccuracyMeters) });
  const captureGps = geo.capture;
  const activeReading = devReading ?? geo.reading;
  const canValidate = computeCanValidate(visibleAssets, selectedId, savedByAsset);
  const { activeLocation, activePoint, isNewPoint, effectiveIndoor } = resolveDrawerLocationState({ locations: props.locations, locationName, pointName, isIndoor });
  const suggestedLocationNames = listSuggestedLocationNames(visibleAssets, props.locations, props.accountName);
  const displayedCoords = resolveDisplayedCoords(activeReading, visibleAssets, selectedId, Boolean(devReading));

  useEffect(() => { captureGps(); }, [captureGps]);

  const handleCaptureGps = useCallback(() => { setDevReading(null); captureGps(); }, [captureGps]);
  const handleSelectAsset = useCallback((assetId: string) => {
    setSelectedId(assetId); setFeedback(null);
    const chosen = visibleAssets.find((asset) => asset.id === assetId);
    if (chosen?.locationSummary?.subdivisionName) setSubdivisionName(chosen.locationSummary.subdivisionName);
    if (chosen?.locationSummary?.pointName) setPointName(chosen.locationSummary.pointName);
    if (chosen && !hasAssetGps(chosen, savedByAsset) && kind === 'VALIDATE') setKind('REGISTER');
  }, [kind, savedByAsset, visibleAssets]);

  const submitCheckin = useCallback(async () => {
    const validationError = getCheckinValidationError(selectedId, locationName, noSignal, Boolean(activeReading));
    if (validationError) { setFeedback(validationError); return; }
    setFeedback(null);
    const payload = buildCheckinPayload({ consumerAccountId: props.consumerAccountId, locationId: activeLocation?.id ?? null, locationName, subdivisionName, pointId: activePoint?.id ?? null, pointName, isIndoor: effectiveIndoor, kind, proofMethod, noSignal, reason, selectedIds: [selectedId], relocationReasons, reading: activeReading });
    setSubmitting(true);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await enqueueOfflineCheckin(payload, payload.capturedAt);
      setSubmitting(false); props.onSaved('Sem internet: check-in salvo na fila offline.'); return;
    }
    const res = await recordCheckinAction(payload);
    setSubmitting(false);
    if (!res.ok) { setFeedback(res.error); return; }
    const nextSaved = { ...savedByAsset, [selectedId]: true };
    const notice = formatCheckinSavedNotice(res.result.outcome, res.result.closerLocationWarning?.name, noSignal ? null : activeReading);
    const remainingPending = visibleAssets.filter((asset) => !hasAssetGps(asset, nextSaved));
    if (visibleAssets.length > 1 && remainingPending.length > 0) {
      setSavedByAsset(nextSaved); setSelectedId(''); setDevReading(null);
      const progressMsg = `${notice} · ${visibleAssets.length - remainingPending.length} de ${visibleAssets.length} concluído(s) — selecione o próximo equipamento.`;
      setFeedback(progressMsg); props.onProgressNotice?.(progressMsg); return;
    }
    props.onSaved(notice);
  }, [activeLocation, activePoint, activeReading, effectiveIndoor, kind, locationName, noSignal, pointName, proofMethod, props, reason, relocationReasons, savedByAsset, selectedId, subdivisionName, visibleAssets]);

  function matchSerial(code: string, method: 'QR_CODE' | 'SERIAL_MANUAL') {
    const matched = visibleAssets.find((asset) => asset.serialNumber?.trim().toLowerCase() === code.trim().toLowerCase());
    if (!matched) { setFeedback(`Nenhum equipamento deste grupo com S/N "${code}".`); return; }
    setProofMethod(method); handleSelectAsset(matched.id);
    setFeedback(`Equipamento ${matched.description} (${matched.serialNumber}) selecionado.`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Registrar ou validar localização">
      <div ref={dialogRef} tabIndex={-1} className="flex max-h-[92vh] w-full max-w-xl flex-col gap-3 overflow-y-auto rounded-t-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 focus:outline-none sm:rounded-[var(--radius-lg)]">
        <div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-[var(--text-primary)]">Check-in de Localização</h2><button type="button" onClick={props.onClose} aria-label="Fechar" className="text-xs text-[var(--text-muted)]">Fechar</button></div>
        <LocationCheckinModeTabs kind={kind} canValidate={canValidate} onChangeKind={setKind} />
        <LocationHierarchySelects activeLocation={activeLocation} suggestedLocationNames={suggestedLocationNames} locationName={locationName} subdivisionName={subdivisionName} pointName={pointName} isNewPoint={isNewPoint} isIndoor={isIndoor} onChangeLocationName={setLocationName} onChangeSubdivisionName={setSubdivisionName} onChangePointName={setPointName} onChangeIsIndoor={setIsIndoor} />
        <LocationCheckinGpsPanel capturing={geo.capturing} noSignal={noSignal} error={geo.error} reason={reason} displayedCoords={displayedCoords} maxRegisterAccuracyMeters={props.policy.maxRegisterAccuracyMeters} isRegisterMode={kind === 'REGISTER'} onCaptureGps={handleCaptureGps} onSimulateDevGps={() => setDevReading(buildSimulatedDevReading())} onToggleNoSignal={setNoSignal} onChangeReason={setReason} />
        <LocationCheckinAssetPicker hardwareAssets={visibleAssets} proofMethod={proofMethod} onChangeProofMethod={setProofMethod} selectedId={selectedId} savedByAsset={savedByAsset} onSelectAsset={handleSelectAsset} onMatchSerial={matchSerial} targetPointId={activePoint?.id ?? null} targetPointName={pointName} relocationReasons={relocationReasons} onChangeRelocationReason={(id, val) => setRelocationReasons((prev) => ({ ...prev, [id]: val }))} />
        {feedback && <p className="text-xs text-[var(--status-info-text)]">{feedback}</p>}
        <button type="button" disabled={submitting || visibleAssets.length === 0} onClick={() => void submitCheckin()} className="rounded bg-[var(--accent-brand)] py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] disabled:opacity-50">{submitting ? 'Enviando...' : kind === 'REGISTER' ? 'Registrar GPS do equipamento' : 'Confirmar validação'}</button>
      </div>
    </div>
  );
}
