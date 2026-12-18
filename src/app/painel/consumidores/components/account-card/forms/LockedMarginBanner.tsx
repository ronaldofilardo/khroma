'use client';

import type { ModalMarginControl } from '../hooks/useModalMarginControl';

/** Exibe os termos comerciais travados após solicitação de equipamento ou ativação. */
export function LockedMarginBanner({ marginControl }: { readonly marginControl: ModalMarginControl }) {
  return (
    <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-3.5 py-2.5 text-xs text-[var(--status-active-text)]">
      <div className="text-sm font-bold text-[var(--status-active-text)]">
        Condições comerciais travadas (aplicadas automaticamente)
      </div>
      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
        Travadas após solicitação de equipamento ao Gestor/Suporte ou ativação da conta.
      </p>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-secondary)]">
        <span>Vencimento: <strong className="text-[var(--text-primary)]">Dia {marginControl.dueDay}</strong></span>
        <span>Plano: <strong className="text-[var(--text-primary)]">{marginControl.contractTermMonths}x</strong></span>
        <span>Margem: <strong className="text-[var(--status-active-text)]">{marginControl.marginPercent.toFixed(2)}%</strong></span>
        <span>
          Base:{' '}
          <strong className="text-[var(--text-primary)]">
            {marginControl.includeProducts ? 'Equipamentos + Serviços (sem CRM)' : 'Apenas Serviços (sem CRM)'}
          </strong>
        </span>
      </div>
    </div>
  );
}
