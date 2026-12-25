'use client';

import { useState, useActionState } from 'react';
import dynamic from 'next/dynamic';
import { initialFormState } from '@/lib/form-state';
import {
  assignLeadAction,
  delegateLeadAction,
  updateLeadStatusAction,
} from '@/app/painel/leads/leads-actions';
import type { LeadItem, LeadsTableProps } from './lead-types';
import { LeadRow } from './lead-row';
import { ActionStateBanner } from './lead-action-banner';

const LeadConvertModal = dynamic(() => import('./lead-convert-modal').then((mod) => mod.LeadConvertModal), { ssr: false });

export function LeadsTable({
  leads,
  partners = [],
  products = [],
  isSupport = false,
  isGestor = false,
  readOnly = false,
  currentOrgId,
}: LeadsTableProps) {
  const [assignState, assignFormAction, isAssignPending] = useActionState(
    assignLeadAction,
    initialFormState,
  );
  const [delegateState, delegateFormAction, isDelegatePending] = useActionState(
    delegateLeadAction,
    initialFormState,
  );
  const [statusState, statusFormAction, isStatusPending] = useActionState(
    updateLeadStatusAction,
    initialFormState,
  );

  const [convertingLead, setConvertingLead] = useState<LeadItem | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <ActionStateBanner state={assignState} />
      <ActionStateBanner state={delegateState} />
      <ActionStateBanner state={statusState} />

      <div className="overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-default)] bg-[var(--surface-inset)] text-xs font-semibold text-[var(--text-secondary)]">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Nome</th>
              <th className="p-3">Contato</th>
              <th className="p-3">DDD</th>
              <th className="p-3">Origem</th>
              <th className="p-3">Status</th>
              <th className="p-3">{readOnly ? 'Acompanhamento' : isGestor ? 'Integrador / Ações' : 'Ações'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-default)]">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[var(--text-muted)]">
                  Nenhum lead registrado no momento.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <LeadRow
                  key={lead.id}
                  lead={lead}
                  partners={partners}
                  products={products}
                  isSupport={isSupport}
                  isGestor={isGestor}
                  readOnly={readOnly}
                  currentOrgId={currentOrgId}
                  assignFormAction={assignFormAction}
                  isAssignPending={isAssignPending}
                  delegateFormAction={delegateFormAction}
                  isDelegatePending={isDelegatePending}
                  statusFormAction={statusFormAction}
                  isStatusPending={isStatusPending}
                  onOpenConvertModal={(leadToConvert) => setConvertingLead(leadToConvert)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {convertingLead && (
        <LeadConvertModal
          lead={convertingLead}
          isOpen={true}
          onClose={() => setConvertingLead(null)}
        />
      )}
    </div>
  );
}
