import { Text } from '@/design-system/typography/text';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import type {
  HistoryBlockRow,
  HistoryChargeRow,
  HistoryComodatoRow,
  HistoryEquipmentRow,
} from '@/modules/billing/server/integrator-history-types';

function fmtIsoDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function HistoryChargesList({
  charges,
  comodatos,
}: {
  readonly charges: readonly HistoryChargeRow[];
  readonly comodatos: readonly HistoryComodatoRow[];
}) {
  if (charges.length === 0 && comodatos.length === 0) return <Text tone="muted">Nenhuma cobrança registrada.</Text>;
  return (
    <div className="flex flex-col gap-4 text-xs">
      <div className="overflow-x-auto rounded border border-[var(--color-border-subtle)]">
        <table className="w-full text-left">
          <thead className="border-b bg-[var(--surface-subtle)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-2.5">Período</th>
              <th className="p-2.5">Consumidor</th>
              <th className="p-2.5">Valor</th>
              <th className="p-2.5">Vencimento</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {charges.map((chg) => (
              <tr key={chg.id}>
                <td className="p-2.5 font-mono">{chg.period}</td>
                <td className="p-2.5">{chg.consumerName}</td>
                <td className="p-2.5 font-semibold">{formatMoney(chg.totalAmount)}</td>
                <td className="p-2.5">{fmtIsoDate(chg.dueDate)}</td>
                <td className="p-2.5">{STATUS_LABEL[chg.status] ?? chg.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {comodatos.length > 0 && (
        <ul className="space-y-1 rounded border border-[var(--color-border-subtle)] p-3">
          {comodatos.map((cmd) => (
            <li key={cmd.id}>
              Comodato {cmd.productName} ({cmd.quantity}x) — {formatMoney(cmd.totalAmount)} · {cmd.status}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function HistoryBlocksAndEquipment({
  mode,
  blocks,
  equipments,
}: {
  readonly mode: 'bloqueios' | 'equipamentos';
  readonly blocks: readonly HistoryBlockRow[];
  readonly equipments: readonly HistoryEquipmentRow[];
}) {
  if (mode === 'bloqueios') {
    if (blocks.length === 0) return <Text tone="muted">Nenhum bloqueio registrado.</Text>;
    return (
      <ul className="space-y-2 text-xs">
        {blocks.map((blk) => (
          <li key={blk.id} className="rounded border border-[var(--color-border-subtle)] p-3">
            <strong>{blk.scope}</strong> — {blk.reason} · Início: {fmtIsoDate(blk.startedAt)}
            {blk.endedAt ? ` · Encerrado: ${fmtIsoDate(blk.endedAt)}` : ' · ATIVO'}
          </li>
        ))}
      </ul>
    );
  }
  if (equipments.length === 0) return <Text tone="muted">Nenhuma solicitação ou movimentação registrada.</Text>;
  return (
    <ul className="space-y-2 text-xs">
      {equipments.map((eq) => (
        <li key={eq.id} className="rounded border border-[var(--color-border-subtle)] p-3">
          <strong>[{eq.kind}]</strong> {eq.summary} — {eq.status} ({fmtIsoDate(eq.occurredAt)})
        </li>
      ))}
    </ul>
  );
}
