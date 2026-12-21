'use client';

import { useState } from 'react';
import { createLocationAction, createPointAction, createSubdivisionAction } from '@/app/painel/consumidores/location-actions';
import type { InstallationLocationDto, LocationPointOptionDto, LocationSubdivisionOptionDto } from '@/app/painel/consumidores/location-dto';

type FormMode = 'location' | 'subdivision' | 'point';

const FIELD_LABELS: Readonly<Record<FormMode, string>> = {
  location: 'Nome do local (ex.: Matriz, Portaria 1)',
  subdivision: 'Nome da subdivisão (ex.: Torre B, 3º andar)',
  point: 'Nome do ponto (ex.: Corredor Norte, Garagem)',
};

export function LocationPointForm(props: {
  readonly mode: FormMode; readonly consumerAccountId: string; readonly locationId?: string;
  readonly subdivisionId?: string; readonly defaultRadiusMeters: number; readonly largeRadiusWarningMeters: number;
  readonly onCreatedLocation: (loc: InstallationLocationDto) => void;
  readonly onCreatedSubdivision: (sub: LocationSubdivisionOptionDto) => void;
  readonly onCreatedPoint: (pt: LocationPointOptionDto) => void;
  readonly onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(props.defaultRadiusMeters);
  const [expiresAt, setExpiresAt] = useState('');
  const [kind, setKind] = useState('ANDAR');
  const [isIndoor, setIsIndoor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSaving(true);
    if (props.mode === 'location') {
      const res = await createLocationAction({ consumerAccountId: props.consumerAccountId, name, radiusMeters, expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null });
      setSaving(false);
      return res.ok ? props.onCreatedLocation(res.location) : setError(res.error);
    }
    if (props.mode === 'subdivision') {
      const res = await createSubdivisionAction({ locationId: props.locationId, name, kind });
      setSaving(false);
      return res.ok ? props.onCreatedSubdivision(res.subdivision) : setError(res.error);
    }
    const res = await createPointAction({ locationId: props.locationId, subdivisionId: props.subdivisionId || null, name, isIndoor });
    setSaving(false);
    return res.ok ? props.onCreatedPoint(res.point) : setError(res.error);
  }

  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-3 text-xs">
      <label className="flex flex-col gap-1 font-medium text-[var(--text-primary)]">{FIELD_LABELS[props.mode]}
        <input value={name} onChange={(ev) => setName(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" />
      </label>
      {props.mode === 'location' && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="flex flex-col gap-1">Raio de tolerância (m)<input type="number" min={5} max={5000} value={radiusMeters} onChange={(ev) => setRadiusMeters(Number(ev.target.value))} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" /></label>
          <label className="flex flex-col gap-1">Término (obra/temporário)<input type="date" value={expiresAt} onChange={(ev) => setExpiresAt(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" /></label>
        </div>
      )}
      {props.mode === 'location' && radiusMeters >= props.largeRadiusWarningMeters && <p className="text-[11px] text-[var(--status-pending-text)]">Raio amplo: será sinalizado para auditoria do SUPORTE.</p>}
      {props.mode === 'subdivision' && (
        <label className="flex flex-col gap-1">Tipo<select value={kind} onChange={(ev) => setKind(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5 text-xs"><option value="TORRE">Torre</option><option value="BLOCO">Bloco</option><option value="ANDAR">Andar</option><option value="SUBSOLO">Subsolo</option><option value="SETOR">Setor</option><option value="OUTRO">Outro</option></select></label>
      )}
      {props.mode === 'point' && <label className="flex items-center gap-2"><input type="checkbox" checked={isIndoor} onChange={(ev) => setIsIndoor(ev.target.checked)} />Ambiente interno (subsolo/galpão — exige QR com GPS fraco)</label>}
      {error && <p className="text-[var(--status-danger-text)]">{error}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={saving || name.trim().length < 2} onClick={() => void submit()} className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] disabled:opacity-50">{saving ? 'Salvando...' : 'Salvar'}</button>
        <button type="button" onClick={props.onCancel} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs">Cancelar</button>
      </div>
    </div>
  );
}
