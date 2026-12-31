'use client';

import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { LeadItem, PartnerItem } from './lead-types';

export function LeadSupportAssignForm({
  leadId,
  currentOrgId,
  partners,
  assignFormAction,
  isAssignPending,
}: {
  readonly leadId: string;
  readonly currentOrgId: string | null;
  readonly partners: readonly PartnerItem[];
  readonly assignFormAction: (payload: FormData) => void;
  readonly isAssignPending: boolean;
}) {
  return (
    <form action={assignFormAction} className="flex items-center gap-1.5">
      <input type="hidden" name="leadId" value={leadId} />
      <select
        name="assignedOrgId"
        defaultValue={currentOrgId ?? ''}
        aria-label="Atribuir parceiro ao lead"
        className={INPUT_CLASS}
        disabled={isAssignPending}
      >
        <option value="" disabled>Atribuir...</option>
        {partners.map((partner) => (
          <option key={partner.id} value={partner.id}>{partner.name}</option>
        ))}
      </select>
      <button
        type="submit"
        className="rounded bg-[var(--color-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:opacity-50 transition"
        disabled={isAssignPending}
        aria-busy={isAssignPending}
      >
        Salvar
      </button>
    </form>
  );
}

export function LeadPartnerStatusForm({
  lead,
  statusFormAction,
  isStatusPending,
  onOpenConvertModal,
  canConvert = true,
}: {
  readonly lead: LeadItem;
  readonly statusFormAction: (payload: FormData) => void;
  readonly isStatusPending: boolean;
  readonly onOpenConvertModal: (lead: LeadItem) => void;
  readonly canConvert?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {canConvert && (
        <button
          type="button"
          onClick={() => onOpenConvertModal(lead)}
          className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition"
        >
          Converter em Cliente
        </button>
      )}
      <form action={statusFormAction} className="inline-flex">
        <input type="hidden" name="leadId" value={lead.id} />
        <button
          type="submit"
          name="status"
          value="DISCARDED"
          className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--status-danger-text)] disabled:opacity-50 transition"
          disabled={isStatusPending}
          aria-busy={isStatusPending}
        >
          Descartar
        </button>
      </form>
    </div>
  );
}
