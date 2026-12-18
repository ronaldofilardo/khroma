'use client';

import type { ReportLineDto } from '@/app/painel/financeiro/dto';
import { isLineContestable } from '@/modules/billing/domain/closing-dispute-reason-rules';
import { LineDisputeCell } from '@/app/painel/financeiro/components/line-dispute-cell';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatLineKind(line: ReportLineDto): string {
  if (line.type === 'FEE') return 'TAXA';
  if (line.informational === true) return '1ª LICENÇA (PAGA)';
  if (line.licenseCycle === 2) return '2ª PRO-RATA';
  return 'CHEIA 3ª+';
}

export function ReportLinesTable({
  lines,
  canContest,
}: {
  readonly lines: readonly ReportLineDto[];
  readonly canContest: boolean;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="mt-2 w-full text-xs">
        <tbody>
          {lines.map((line) => (
            <tr
              key={line.id}
              className={
                line.informational === true
                  ? 'text-[var(--text-muted)]'
                  : line.type === 'FEE'
                    ? 'text-[var(--text-secondary)]'
                    : 'text-[var(--color-text-secondary)]'
              }
            >
              <td className="py-0.5 pr-2">
                {formatLineKind(line)} — {line.description}
              </td>
              <td className="py-0.5 text-right">
                {line.quantity > 1 && `${line.quantity} × ${formatMoney(line.unitPrice)} = `}
                {formatMoney(line.amount)}
              </td>
              <td className="py-0.5 pl-2 text-right">
                <LineDisputeCell line={line} canContest={canContest && isLineContestable(line)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
