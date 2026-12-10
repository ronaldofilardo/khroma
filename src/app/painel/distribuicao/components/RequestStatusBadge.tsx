'use client';

import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';
import {
  getRequestStatusDisplay,
  type RequestStatusTone,
} from '@/modules/equipment/domain/request-partition-rules';

const TONE_CLASSES: Record<RequestStatusTone, string> = {
  amber: 'bg-amber-500/10 border border-amber-500/30 text-amber-500',
  emerald: 'bg-emerald-100 text-emerald-800',
  red: 'bg-red-100 text-red-800',
  slate: 'bg-slate-200 text-slate-800',
  indigo: 'bg-indigo-100 text-indigo-800',
};

type BadgeProps = {
  readonly status: EquipmentRequestStatus;
  readonly resolvedAt?: Date | string | null;
  readonly responseNotes?: string | null;
  readonly customLabel?: string;
};

export function RequestStatusBadge({ status, resolvedAt, responseNotes, customLabel }: BadgeProps) {
  const display = getRequestStatusDisplay(status);
  const formattedDate = resolvedAt
    ? new Date(resolvedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : null;

  return (
    <div className="flex flex-col items-end gap-0.5">
      <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${TONE_CLASSES[display.tone]}`}>
        {customLabel ?? display.label}
      </span>
      {formattedDate && (
        <span className="text-[10px] text-[var(--color-text-muted)]">em {formattedDate}</span>
      )}
      {responseNotes && (
        <span title={responseNotes} className="max-w-[200px] truncate text-[10px] text-[var(--color-text-secondary)] italic">
          {responseNotes}
        </span>
      )}
    </div>
  );
}
