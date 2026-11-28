'use client';

import type { LeadItem, PartnerItem } from './lead-types';
import { getStatusBadge } from './lead-status-badge';

export function LeadAssignmentBadges({
  lead,
  isGestor,
  isDirectlyWithGestor,
  assignedPartner,
  partnerName,
}: {
  readonly lead: LeadItem;
  readonly isGestor: boolean;
  readonly isDirectlyWithGestor: boolean;
  readonly assignedPartner: PartnerItem | undefined;
  readonly partnerName: string;
}) {
  return (
    <td className="p-3">
      <div className="flex flex-col gap-1 items-start">
        {getStatusBadge(lead.status)}
        {isGestor && isDirectlyWithGestor && (
          <span className="inline-flex items-center rounded bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[10px] font-medium text-blue-400">
            Sua Operação Direta
          </span>
        )}
        {isGestor && !isDirectlyWithGestor && assignedPartner && (
          <span
            className="inline-flex items-center rounded bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-400 truncate max-w-[140px]"
            title={`Integrador: ${assignedPartner.name}`}
          >
            Integrador: {assignedPartner.name}
          </span>
        )}
        {!isGestor && lead.assignedOrgId && (
          <span
            className="text-[11px] text-[var(--text-secondary)] truncate max-w-[120px]"
            title={partnerName}
          >
            {partnerName}
          </span>
        )}
      </div>
    </td>
  );
}
