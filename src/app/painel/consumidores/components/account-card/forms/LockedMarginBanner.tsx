'use client';

import type { ModalMarginControl } from '../hooks/useModalMarginControl';

/** Exibe os termos travados pela 1ª inserção de forma somente leitura. */
export function LockedMarginBanner({ marginControl }: { readonly marginControl: ModalMarginControl }) {
  return (
    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
      <div className="font-semibold text-emerald-300">
        🔒 Margem definida na 1ª inserção (aplicada automaticamente)
      </div>
      <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[var(--text-secondary)]">
        <span>Vencimento: <strong className="text-[var(--text-primary)]">Dia {marginControl.dueDay}</strong></span>
        <span>Margem: <strong className="text-emerald-400">{marginControl.marginPercent.toFixed(2)}%</strong></span>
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
