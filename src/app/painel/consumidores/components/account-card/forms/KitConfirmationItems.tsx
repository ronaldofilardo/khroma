import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { KitConfirmationSummary } from './kit-confirmation-summary';

type Props = Pick<KitConfirmationSummary, 'equipments' | 'sharedServices'>;

const formatMonthlyAmount = (amount: number | null, quantity = 1) =>
  amount === null ? 'Sem preço vigente' : `${formatMoney(amount * quantity)}/mês`;

export function KitConfirmationItems({ summary }: { readonly summary: Props }) {
  return (
    <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3">
      {summary.equipments.map((eq, idx) => (
        <div key={`${eq.label}-${idx}`} className="py-2 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
            <span>{eq.quantity > 1 ? `${eq.quantity}× ` : ''}{eq.label}</span>
            <span className="tabular-nums">{formatMonthlyAmount(eq.unitSupportAmount, eq.quantity)}</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{eq.detail}</p>
          {eq.services.length > 0 && (
            <ul className="mt-1 space-y-0.5 pl-3 text-xs text-[var(--text-secondary)]">
              {eq.services.map((srv, srvIdx) => (
                <li key={`${srv.name}-${srvIdx}`} className="flex justify-between gap-2">
                  <span>• {srv.name}{eq.quantity > 1 ? ` (${eq.quantity}×)` : ''}{srv.required ? ' — básico incluído' : ''}</span>
                  <span className="tabular-nums">{formatMonthlyAmount(srv.monthlyAmount, eq.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {summary.sharedServices.length > 0 && (
        <div className="pt-2">
          <span className="font-semibold text-[var(--text-primary)]">Serviços compartilhados do kit</span>
          <ul className="mt-1 space-y-0.5 pl-3 text-xs text-[var(--text-secondary)]">
            {summary.sharedServices.map((srv, srvIdx) => (
              <li key={`${srv.name}-${srvIdx}`} className="flex justify-between gap-2">
                <span>• {srv.name}</span>
                <span className="tabular-nums">{formatMonthlyAmount(srv.monthlyAmount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
