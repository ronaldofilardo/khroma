'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Modal } from '@/design-system/primitives/modal';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { KitConfirmationSummary } from './kit-confirmation-summary';

type Props = {
  readonly isOpen: boolean;
  readonly summary: KitConfirmationSummary;
  readonly submitLabel: string;
  readonly pending: boolean;
  readonly errorMessage: string;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
};

/** Modal de revisão antes de gravar o kit: equipamentos × serviços e Suporte vs Cliente Final. */
export function KitConfirmationModal({
  isOpen, summary, submitLabel, pending, errorMessage, onClose, onConfirm,
}: Props) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title={`Confirmar Kit — ${summary.kitName}`}
      description={`Revise equipamentos, serviços e parcelas (${summary.termMonths}x · venc. dia ${summary.dueDay}) antes de gravar.`}
    >
      <div className="flex flex-col gap-4 text-xs">
        <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3">
          {summary.equipments.map((eq, idx) => (
            <div key={`${eq.label}-${idx}`} className="py-2 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
                <span>{eq.quantity > 1 ? `${eq.quantity}× ` : ''}{eq.label}</span>
                <span className="tabular-nums">{formatMoney(eq.unitSupportAmount * eq.quantity)}/mês</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{eq.detail}</p>
              {eq.services.length > 0 && (
                <ul className="mt-1 space-y-0.5 pl-3 text-[11px] text-[var(--text-secondary)]">
                  {eq.services.map((srv) => (
                    <li key={srv.name} className="flex justify-between gap-2">
                      <span>• {srv.name}{eq.quantity > 1 ? ` (${eq.quantity}×)` : ''}</span>
                      <span className="tabular-nums">{formatMoney(srv.monthlyAmount * eq.quantity)}/mês</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {summary.sharedServices.length > 0 && (
            <div className="pt-2">
              <span className="font-semibold text-[var(--text-primary)]">Serviços compartilhados do kit</span>
              <ul className="mt-1 space-y-0.5 pl-3 text-[11px] text-[var(--text-secondary)]">
                {summary.sharedServices.map((srv) => (
                  <li key={srv.name} className="flex justify-between gap-2">
                    <span>• {srv.name}</span>
                    <span className="tabular-nums">{formatMoney(srv.monthlyAmount)}/mês</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 space-y-1">
            <span className="font-bold text-[var(--text-primary)]">Pago ao Suporte ({summary.termMonths}x)</span>
            {summary.crmAmount > 0 && (
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Licença CRM (KMS-0101):</span>
                <span className="tabular-nums">{formatMoney(summary.crmAmount)}/mês</span>
              </div>
            )}
            <div className="flex justify-between pt-1 border-t border-[var(--border-subtle)] text-sm font-bold text-[var(--text-primary)]">
              <span>Total Suporte:</span>
              <span className="tabular-nums">{formatMoney(summary.supportMonthlyTotal)}/mês</span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3 space-y-1">
            <span className="font-bold text-[var(--status-active-text)]">Cobrado do Cliente Final ({summary.termMonths}x)</span>
            <div className="flex justify-between text-[11px] text-[var(--status-active-text)]">
              <span>Margem ({summary.marginPercent.toFixed(2)}%):</span>
              <span className="tabular-nums">+ {formatMoney(summary.marginAmount)}/mês</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[var(--status-active-border)] text-sm font-bold text-[var(--status-active-text)]">
              <span>Parcela Cliente:</span>
              <span className="tabular-nums">{formatMoney(summary.clientMonthlyTotal)}/mês</span>
            </div>
          </div>
        </div>

        {errorMessage !== '' && <FormFeedback ok={false} message={errorMessage} />}

        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Voltar e editar</Button>
          <Button type="button" onClick={onConfirm} disabled={pending} aria-busy={pending}>
            {pending ? 'Salvando…' : `Confirmar e ${submitLabel}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
