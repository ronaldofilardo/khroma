'use client';

import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';

const STEP_LABELS: Readonly<Record<string, string>> = {
  SOLICITACAO: 'Aguardando boleto',
  BOLETO_ENVIADO: 'Boleto enviado',
  PAGO_INFORMADO: 'Pagamento informado',
  PAGA: 'Paga',
};

type Props = {
  readonly row: ScopedComodatoRowDto;
  readonly selectable: boolean;
  readonly selected: boolean;
  readonly onToggleSelect: () => void;
  readonly onSendBoleto: () => void;
  readonly onConfirmPayment: (installmentId: string) => void;
};

const formatActiveInstallment = (active: ScopedComodatoRowDto['activeInstallment']): string =>
  active ? `${active.installmentNumber}/${active.totalInstallments} · ${formatMoney(active.amount)} · ${new Date(active.dueDate).toLocaleDateString('pt-BR')}` : '—';

export function ComodatoBoletosRow({
  row, selectable, selected, onToggleSelect, onSendBoleto, onConfirmPayment,
}: Props) {
  const active = row.activeInstallment;
  const stepLabel = active?.step ? (STEP_LABELS[active.step] ?? active.step) : row.status;
  return (
    <tr>
      <td className="w-7 py-2 pr-1">
        {selectable && (
          <input type="checkbox" checked={selected} onChange={onToggleSelect} aria-label={`Selecionar ${row.productCode}`} className="h-3.5 w-3.5 accent-[var(--accent-brand)]" />
        )}
      </td>
      <td className="py-2 font-mono">{row.requestCode ?? '—'}</td>
      <td className="py-2">
        <div>{row.productCode} — {row.productName} ({row.quantity}x)</div>
        {row.linkedSerials.length > 0 && (
          <div className="mt-0.5 flex flex-wrap gap-1">
            {row.linkedSerials.map((sn) => (
              <span key={sn.serialNumber} className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-info-text)]">
                {sn.serialNumber} ({sn.linkStatus === 'RESERVED' ? 'Reservado' : 'Ativo'})
              </span>
            ))}
          </div>
        )}
      </td>
      <td className="py-2 font-mono font-semibold">{row.paidInstallmentsCount}/{row.installmentsCount} pagas</td>
      <td className="py-2 font-mono">{formatActiveInstallment(active)}</td>
      <td className="py-2">
        <span className="rounded bg-[var(--surface-inset)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">{stepLabel}</span>
        {active?.boletoReference && <span className="ml-1.5 font-mono text-[10px] text-[var(--text-muted)]">Ref: {active.boletoReference}</span>}
      </td>
      <td className="py-2 text-right">
        {active?.isUnifiedWithActivation && (
          <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
            Via ativação (1ª licença)
          </span>
        )}
        {active?.canSendBoleto && <Button variant="outline" size="sm" onClick={onSendBoleto}>Enviar Boleto</Button>}
        {active?.canConfirmPayment && <Button variant="solid" size="sm" onClick={() => onConfirmPayment(active.id)}>Confirmar Pagamento</Button>}
      </td>
    </tr>
  );
}
