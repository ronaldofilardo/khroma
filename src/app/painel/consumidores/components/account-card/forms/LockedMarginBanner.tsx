'use client';

import type { ModalMarginControl } from '../hooks/useModalMarginControl';

/** Exibe os termos travados pela 1ª inserção de forma somente leitura. */
export function LockedMarginBanner({ marginControl }: { readonly marginControl: ModalMarginControl }) {
  return (
    <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-3.5 py-2.5 text-xs text-[var(--status-active-text)]">
      <div className="text-sm font-bold text-[var(--status-active-text)]">
        🔒 Margem definida na 1ª inserção (aplicada automaticamente)
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-secondary)]">
        <span>Vencimento: <strong className="text-[var(--text-primary)]">Dia {marginControl.dueDay}</strong></span>
        <span>Margem: <strong className="text-[var(--status-active-text)]">{marginControl.marginPercent.toFixed(2)}%</strong></span>
        <span>
          Base:{' '}
          <strong className="text-[var(--text-primary)]">
            {marginControl.includeProducts ? 'Serviços + equipamentos (sem CRM)' : 'Apenas serviços (sem CRM)'}
          </strong>
        </span>
      </div>
    </div>
  );
}
