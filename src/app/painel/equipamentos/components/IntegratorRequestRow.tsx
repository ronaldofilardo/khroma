'use client';

import { useEffect, useRef, useState } from 'react';
import { summarizeRequestReceipt } from '@/modules/equipment/domain/request-receipt-summary-rules';
import type { EquipmentRequestDto } from '../types';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { RequestStatusBadge } from '@/app/painel/distribuicao/components/RequestStatusBadge';
import { RequestFulfillmentCell } from './RequestFulfillmentCell';
import { IntegratorRequestDetailsRow } from './IntegratorRequestDetailsRow';
import { RequestModelClientCell, RequestRowActionsCell } from './IntegratorRequestRowCells';

type RowProps = {
  readonly requestRecord: EquipmentRequestDto;
  readonly isHighlighted?: boolean;
  readonly isChild?: boolean;
  readonly defaultTargetName: string;
  readonly onNavigateToStock?: (code: string) => void;
};

export function IntegratorRequestRow({
  requestRecord, isHighlighted = false, isChild = false, defaultTargetName, onNavigateToStock,
}: RowProps) {
  const rowRef = useRef<HTMLTableRowElement>(null);
  const [showDetails, setShowDetails] = useState(false);
  const targetName = requestRecord.targetOrg?.name;
  const hasExtraDetails = Boolean(
    requestRecord.responseNotes || requestRecord.notes || (targetName && targetName !== defaultTargetName),
  );

  useEffect(() => {
    if (isHighlighted) rowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isHighlighted]);

  const baseTone = isChild ? 'bg-[var(--surface-inset)]/40 hover:bg-[var(--color-surface-subtle)]' : 'hover:bg-[var(--color-surface-subtle)]';
  const rowTone = isHighlighted ? `${baseTone} bg-[var(--status-info-surface)] ring-1 ring-inset ring-[var(--status-info-text)]` : baseTone;

  return (
    <>
      <tr ref={rowRef} className={rowTone}>
        <td className={isChild ? 'py-3 pl-6 border-l-2 border-[var(--status-info-border)]' : 'py-3'}>
          <RequestCodeBadge code={requestRecord.requestCode} />
          <span className="mt-1 block text-[11px] text-[var(--color-text-secondary)]">
            {new Date(requestRecord.createdAt).toLocaleDateString('pt-BR')}
          </span>
        </td>
        <RequestModelClientCell requestRecord={requestRecord} />
        <td className="py-3">
          <RequestFulfillmentCell
            summary={summarizeRequestReceipt(requestRecord)}
            requestCode={requestRecord.requestCode}
            onNavigateToStock={onNavigateToStock}
          />
        </td>
        <td className="py-3 text-right">
          <RequestStatusBadge
            status={requestRecord.status}
            resolvedAt={requestRecord.resolvedAt}
            customLabel={requestRecord.status === 'PENDENTE' ? 'Aguardando Atendimento' : undefined}
          />
        </td>
        <RequestRowActionsCell
          requestId={requestRecord.id}
          isPending={requestRecord.status === 'PENDENTE'}
          hasExtraDetails={hasExtraDetails}
          showDetails={showDetails}
          onToggleDetails={() => setShowDetails((prev) => !prev)}
        />
      </tr>
      {showDetails && hasExtraDetails && (
        <IntegratorRequestDetailsRow
          responseNotes={requestRecord.responseNotes}
          notes={requestRecord.notes}
          targetOrgName={targetName}
          defaultTargetName={defaultTargetName}
          isChild={isChild}
        />
      )}
    </>
  );
}
