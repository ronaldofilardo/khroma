'use client';

import type { LeadRowProps } from './lead-types';
import { LeadPartnerStatusForm, LeadSupportAssignForm } from './lead-action-forms';
import { LeadGestorDelegateForm } from './lead-gestor-delegate-form';
import { LeadAssignmentBadges } from './lead-assignment-badges';

const TERMINAL_STATUSES = new Set(['CONVERTED', 'DISCARDED', 'DUPLICATE']);

function LeadActionsCell(props: LeadRowProps & { readonly isTerminal: boolean }) {
  const {
    lead, partners, isSupport, isGestor, readOnly = false, currentOrgId, isTerminal,
    assignFormAction, isAssignPending, delegateFormAction, isDelegatePending,
    statusFormAction, isStatusPending, onOpenConvertModal,
  } = props;
  if (isTerminal) return <span className="text-xs text-[var(--text-muted)]">Encerrado</span>;
  if (readOnly) return <span className="text-xs text-[var(--text-muted)]">Somente leitura</span>;
  const statusForm = (
    <LeadPartnerStatusForm
      lead={lead}
      statusFormAction={statusFormAction}
      isStatusPending={isStatusPending}
      onOpenConvertModal={onOpenConvertModal}
      canConvert={!isGestor}
    />
  );
  if (isSupport) {
    return (
      <LeadSupportAssignForm
        leadId={lead.id} currentOrgId={lead.assignedOrgId} partners={partners}
        assignFormAction={assignFormAction} isAssignPending={isAssignPending}
      />
    );
  }
  if (isGestor) {
    return (
      <div className="flex flex-col gap-2">
        <LeadGestorDelegateForm
          leadId={lead.id} currentAssignedOrgId={lead.assignedOrgId} currentOrgId={currentOrgId}
          partners={partners} delegateFormAction={delegateFormAction} isDelegatePending={isDelegatePending}
        />
        {lead.status === 'ASSIGNED' && lead.assignedOrgId === currentOrgId && statusForm}
      </div>
    );
  }
  return lead.status === 'ASSIGNED' ? statusForm : null;
}

export function LeadRow(props: LeadRowProps) {
  const { lead, partners, isGestor, currentOrgId } = props;
  const isTerminal = TERMINAL_STATUSES.has(lead.status);
  const isDirectlyWithGestor = isGestor && lead.assignedOrgId === currentOrgId;
  const assignedPartner = partners.find((partner) => partner.id === lead.assignedOrgId);
  const partnerName =
    assignedPartner?.name ?? (isDirectlyWithGestor ? 'Sua Operação Direta' : lead.assignedOrgId ? 'Parceiro Vinculado' : 'Não atribuído');

  return (
    <tr className="hover:bg-[var(--surface-card)]/50 transition">
      <td className="p-3 whitespace-nowrap text-xs text-[var(--text-muted)]">
        {new Date(lead.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
      </td>
      <td className="p-3 font-medium text-[var(--text-primary)]">
        {lead.name}
        {lead.message && (
          <div className="mt-0.5 max-w-xs truncate text-xs text-[var(--text-secondary)]" title={lead.message}>
            {lead.message}
          </div>
        )}
      </td>
      <td className="p-3 text-xs">
        <div className="text-[var(--text-primary)]">{lead.email}</div>
        <div className="text-[var(--text-secondary)]">{lead.phone}</div>
      </td>
      <td className="p-3 font-mono font-bold text-xs text-[var(--text-primary)]">{lead.ddd ? `(${lead.ddd})` : '—'}</td>
      <td className="p-3 text-xs text-[var(--text-secondary)]">{lead.origin}</td>
      <LeadAssignmentBadges
        lead={lead}
        isGestor={isGestor}
        isDirectlyWithGestor={isDirectlyWithGestor}
        assignedPartner={assignedPartner}
        partnerName={partnerName}
      />
      <td className="p-3">
        <LeadActionsCell {...props} isTerminal={isTerminal} />
      </td>
    </tr>
  );
}
