'use client';

import { useActionState, useEffect } from 'react';
import { escalateKitShortageAction } from '@/modules/equipment/server/kit-escalation-action';
import type { KitShortageLine, KitStockBreakdown } from '@/modules/equipment/domain/kit-stock-shortage-rules';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type Props = {
  readonly requestId: string;
  readonly breakdown: KitStockBreakdown;
  readonly canEscalate: boolean;
  readonly compact?: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
};

function ShortageLineRow({ line }: { readonly line: KitShortageLine }) {
  return (
    <tr className="border-t border-[var(--border-subtle)] text-[11px]">
      <td className="py-1.5 pr-2 font-medium text-[var(--text-primary)]">{line.productCode} — {line.productName}</td>
      <td className="py-1.5 px-2 text-right font-mono">{line.required}</td>
      <td className="py-1.5 px-2 text-right font-mono">{line.inStock}</td>
      <td className="py-1.5 px-2 text-right font-mono">{line.inTransit}</td>
      <td className={`py-1.5 pl-2 text-right font-mono font-bold ${line.missing > 0 ? 'text-[var(--status-danger-text)]' : 'text-[var(--status-active-text)]'}`}>
        {line.missing}
      </td>
    </tr>
  );
}

export function AssembleKitShortagePanel({ requestId, breakdown, canEscalate, compact = false, onClose, onSuccess }: Props) {
  const [state, formAction, isPending] = useActionState(escalateKitShortageAction, initialRequestActionState);

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state.ok, onSuccess, onClose]);

  const lines = breakdown.cameras ? [breakdown.parent, breakdown.cameras] : [breakdown.parent];

  return (
    <div className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 flex flex-col gap-3">
      <div className="text-[var(--status-danger-text)]">
        <p className="font-bold text-xs">{compact ? 'Faltam equipamentos para os demais kits deste pedido' : 'Estoque insuficiente para montar este kit'}</p>
        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
          {!breakdown.hasShortage
            ? 'Os itens necessários para este kit já estão em trânsito do Suporte Central.'
            : compact
              ? 'Escalonar agora encaminha o pedido inteiro ao Suporte Central e pausa a montagem local até o retorno. Se preferir atender parcialmente agora, monte e despache primeiro o(s) kit(s) disponíveis acima.'
              : 'Confira as quantidades faltantes abaixo para encaminhar ao Suporte Central.'}
        </p>
      </div>
      {state.message && (
        <div className={`rounded p-2 text-[11px] font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)]'}`}>
          {state.message}
        </div>
      )}
      <div className="overflow-x-auto rounded bg-[var(--color-surface)] p-2 border border-[var(--border-subtle)]">
        <table className="w-full text-left">
          <thead className="text-[10px] text-[var(--text-secondary)] uppercase">
            <tr>
              <th className="py-1 pr-2">Equipamento</th>
              <th className="py-1 px-2 text-right">Pedido</th>
              <th className="py-1 px-2 text-right">Estoque</th>
              <th className="py-1 px-2 text-right">Trânsito</th>
              <th className="py-1 pl-2 text-right">Faltante</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => <ShortageLineRow key={line.productId} line={line} />)}
          </tbody>
        </table>
      </div>
      {breakdown.hasShortage && canEscalate ? (
        <form action={formAction} className="flex flex-col gap-2">
          <input type="hidden" name="originRequestId" value={requestId} />
          {!compact && <textarea name="notes" rows={2} placeholder="Observação opcional para o Suporte Central..." className={INPUT_CLASS} />}
          <div className="flex justify-end gap-2">
            {!compact && <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">Cancelar</button>}
            <button type="submit" disabled={isPending} className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
              {isPending ? 'Enviando...' : 'Solicitar Faltantes ao Suporte'}
            </button>
          </div>
        </form>
      ) : !compact ? (
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">Fechar</button>
        </div>
      ) : null}
    </div>
  );
}
