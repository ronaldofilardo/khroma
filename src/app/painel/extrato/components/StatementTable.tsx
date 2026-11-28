'use client';

import { Text } from '@/design-system/typography/text';

export type StatementLineDto = {
  readonly id: string;
  readonly period: string;
  readonly productCode: string;
  readonly productName: string;
  readonly runStatus: string;
  readonly description: string;
  readonly sharePercent: number;
  readonly baseAmount: number;
  readonly amount: number;
  readonly status: string;
};

const STATUS_LABEL: Readonly<Record<string, string>> = {
  PREVISTO: 'Previsto',
  PAGO: 'Pago',
  CONCILIADO: 'Conciliado',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  PREVISTO: 'bg-amber-100 text-amber-800',
  PAGO: 'bg-blue-100 text-blue-800',
  CONCILIADO: 'bg-emerald-100 text-emerald-800',
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function StatementTable({ lines }: { readonly lines: readonly StatementLineDto[] }) {
  if (lines.length === 0) {
    return <Text tone="muted">Nenhuma parcela apurada para a sua carteira ainda.</Text>;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-gray-500">
          <th className="py-2 pr-3">Período</th>
          <th className="py-2 pr-3">Produto</th>
          <th className="py-2 pr-3">Parcela</th>
          <th className="py-2 pr-3 text-right">Base da carteira</th>
          <th className="py-2 pr-3 text-right">%</th>
          <th className="py-2 pr-3 text-right">Valor</th>
          <th className="py-2 pr-3">Status</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.id} className="border-b border-[var(--color-border-subtle)]">
            <td className="py-2 pr-3">{line.period}</td>
            <td className="py-2 pr-3">
              <span className="font-medium">{line.productCode}</span>
              <span className="ml-1 text-xs text-gray-600">{line.productName}</span>
            </td>
            <td className="py-2 pr-3 text-xs text-gray-600">{line.description}</td>
            <td className="py-2 pr-3 text-right">{formatMoney(line.baseAmount)}</td>
            <td className="py-2 pr-3 text-right">{line.sharePercent.toFixed(2)}%</td>
            <td className="py-2 pr-3 text-right font-semibold">{formatMoney(line.amount)}</td>
            <td className="py-2 pr-3">
              <span
                className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[line.status] ?? 'bg-gray-200 text-gray-700'}`}
              >
                {STATUS_LABEL[line.status] ?? line.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
