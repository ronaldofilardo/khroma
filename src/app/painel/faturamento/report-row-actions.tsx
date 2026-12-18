'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  emitClosingReportAction,
  emitComplementChargeAction,
} from '@/app/painel/financeiro/closing-report-actions';
import { settleClosingReportAction } from '@/app/painel/faturamento/closing-settlement-actions';
import { ComplementSettleButton } from '@/app/painel/faturamento/complement-settle-button';
import { initialFormState } from '@/lib/form-state';

const COMPLEMENT_ELIGIBLE = new Set([
  'AGUARDANDO_PAGAMENTO',
  'AGUARDANDO_RESOLUCAO',
  'VENCIDO',
  'QUITADO',
]);
const SETTLABLE_STATUSES = new Set(['AGUARDANDO_PAGAMENTO', 'VENCIDO']);

function ActionButtonForm({
  action,
  reportId,
  label,
  pendingLabel,
  variant = 'solid',
}: {
  readonly action: (prev: typeof initialFormState, fd: FormData) => Promise<typeof initialFormState>;
  readonly reportId: string;
  readonly label: string;
  readonly pendingLabel: string;
  readonly variant?: 'solid' | 'outline';
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="reportId" value={reportId} />
      <Button type="submit" size="sm" variant={variant} disabled={pending}>
        {pending ? pendingLabel : label}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function ReportRowActions({
  reportId,
  status,
  cutoffDate = null,
  hasPendingConfirmedDisputes,
  openComplements = [],
}: {
  readonly reportId: string;
  readonly status: string;
  readonly cutoffDate?: string | null;
  readonly hasPendingConfirmedDisputes: boolean;
  readonly openComplements?: readonly { readonly id: string; readonly amount: number }[];
}) {
  const cutoffReached = cutoffDate === null || new Date(cutoffDate).getTime() <= Date.now();
  const showEmit = status === 'GERADO' && cutoffReached;
  const showSettle = SETTLABLE_STATUSES.has(status);
  const showComplementEmit = COMPLEMENT_ELIGIBLE.has(status) && hasPendingConfirmedDisputes;
  const hasAny = showEmit || showSettle || showComplementEmit || openComplements.length > 0;
  if (!hasAny) return <span className="text-xs text-[var(--text-muted)]">—</span>;

  return (
    <div className="flex flex-col items-end gap-1.5">
      {showEmit && (
        <ActionButtonForm
          action={emitClosingReportAction}
          reportId={reportId}
          label="Emitir cobrança"
          pendingLabel="Emitindo…"
        />
      )}
      {showSettle && (
        <ActionButtonForm
          action={settleClosingReportAction}
          reportId={reportId}
          label="Quitar fechamento"
          pendingLabel="Quitando…"
        />
      )}
      {showComplementEmit && (
        <ActionButtonForm
          action={emitComplementChargeAction}
          reportId={reportId}
          label="Emitir complementar"
          pendingLabel="Emitindo…"
          variant="outline"
        />
      )}
      {openComplements.map((entry) => (
        <ComplementSettleButton key={entry.id} complementId={entry.id} amount={entry.amount} />
      ))}
    </div>
  );
}
