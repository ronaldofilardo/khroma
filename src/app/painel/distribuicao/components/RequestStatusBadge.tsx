'use client';

import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';
import {
  getRequestStatusDisplay,
  type RequestStatusTone,
} from '@/modules/equipment/domain/request-partition-rules';

const TONE_CLASSES: Record<RequestStatusTone, string> = {
  amber: 'bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] text-[var(--status-pending-text)]',
  emerald: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  red: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  slate: 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]',
  indigo: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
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
