'use client';

import type { EquipmentMovementEntryDto, EquipmentTimelineDto } from '@/modules/equipment/domain/movement-types';
import { RequestCodeBadge } from './RequestCodeBadge';

export function TimelineMovementsList({ movements }: { readonly movements: readonly EquipmentMovementEntryDto[] }) {
  if (movements.length === 0) {
    return <p className="py-4 text-center text-[var(--text-muted)]">Nenhuma movimentação registrada no ledger.</p>;
  }
  return (
    <ol className="space-y-2 border-l-2 border-[var(--border-subtle)] pl-3">
      {movements.map((mov) => (
        <li key={mov.id} className="rounded border border-[var(--border-subtle)] p-2.5">
          <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
            <span>{mov.fromStatus ?? 'INÍCIO'} → {mov.toStatus}</span>
            <span className="text-[11px] font-normal text-[var(--text-muted)]">
              {new Date(mov.occurredAt).toLocaleString('pt-BR')}
            </span>
          </div>
          {(mov.fromOrgName || mov.toOrgName) && (
            <div className="mt-1 text-[var(--text-secondary)]">
              {mov.fromOrgName ?? 'Origem'} → {mov.toOrgName ?? 'Destino'}
            </div>
          )}
          {mov.requestCode && (
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <span>Pedido:</span>
              <RequestCodeBadge code={mov.requestCode} />
            </div>
          )}
          {mov.reason && <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{mov.reason}</div>}
        </li>
      ))}
    </ol>
  );
}

export function TimelineMetaSummary({ timeline }: { readonly timeline: EquipmentTimelineDto }) {
  const hasLinks = Boolean(timeline.replacesSerial || timeline.replacedBySerial || timeline.parentSerial);
  return (
    <>
      {hasLinks && (
        <div className="rounded border border-[var(--border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 space-y-1 text-[var(--text-secondary)]">
          {timeline.replacesSerial && <div>Substitui S/N: <strong className="font-mono text-[var(--text-primary)]">{timeline.replacesSerial}</strong></div>}
          {timeline.replacedBySerial && <div>Substituído por S/N: <strong className="font-mono text-[var(--text-primary)]">{timeline.replacedBySerial}</strong></div>}
          {timeline.parentSerial && <div>Acoplado ao kit S/N: <strong className="font-mono text-[var(--text-primary)]">{timeline.parentSerial}</strong></div>}
        </div>
      )}
      {timeline.components.length > 0 && (
        <div className="text-[var(--text-secondary)]">
          Componentes do kit: {timeline.components.map((comp) => `${comp.serialNumber} (${comp.status})`).join(', ')}
        </div>
      )}
    </>
  );
}
