'use client';

import type { PartnerItem } from './lead-types';

export function LeadGestorDelegateForm({
  leadId,
  currentAssignedOrgId,
  currentOrgId,
  partners,
  delegateFormAction,
  isDelegatePending,
}: {
  readonly leadId: string;
  readonly currentAssignedOrgId: string | null;
  readonly currentOrgId?: string;
  readonly partners: readonly PartnerItem[];
  readonly delegateFormAction: (payload: FormData) => void;
  readonly isDelegatePending: boolean;
}) {
  const isDirectlyWithGestor = currentAssignedOrgId === currentOrgId;

  if (partners.length === 0) {
    return (
      <div className="text-[11px] text-[var(--text-muted)] italic">
        Nenhum integrador na sua carteira
      </div>
    );
  }

  return (
    <form action={delegateFormAction} className="flex items-center gap-1.5">
      <input type="hidden" name="leadId" value={leadId} />
      <select
        name="integratorOrgId"
        defaultValue={isDirectlyWithGestor ? '' : (currentAssignedOrgId ?? '')}
        aria-label="Vincular integrador ao lead"
        className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none max-w-[160px]"
        disabled={isDelegatePending}
      >
        <option value="" disabled>
          {isDirectlyWithGestor ? 'Selecionar Integrador...' : 'Trocar Integrador...'}
        </option>
        {partners.map((partner) => (
          <option key={partner.id} value={partner.id}>{partner.name}</option>
        ))}
      </select>
      <button
        type="submit"
        className="rounded bg-[var(--color-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:opacity-50 transition whitespace-nowrap"
        disabled={isDelegatePending}
      >
        {isDirectlyWithGestor ? 'Vincular' : 'Alterar'}
      </button>
    </form>
  );
}
