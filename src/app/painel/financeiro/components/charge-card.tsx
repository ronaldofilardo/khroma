'use client';

import { formatMoney } from '@/lib/format';
import type { ChargeDto } from '@/app/painel/financeiro/dto';
import { CancelButton, MarkPaidButton } from './charge-action-buttons';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  EMITIDA: 'Emitida',
  PAGA: 'Paga',
  VENCIDA: 'Vencida',
  CANCELADA: 'Cancelada',
  ESTORNADA: 'Estornada',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  EMITIDA: 'bg-blue-100 text-blue-800',
  PAGA: 'bg-emerald-100 text-emerald-800',
  VENCIDA: 'bg-red-100 text-red-800',
  CANCELADA: 'bg-gray-200 text-gray-700',
  ESTORNADA: 'bg-amber-100 text-amber-800',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function ChargeCard({ charge, canManage }: { readonly charge: ChargeDto; readonly canManage: boolean }) {
  const open = charge.status === 'EMITIDA' || charge.status === 'VENCIDA';
  const serviceTotal = charge.lines
    .filter((line) => line.type === 'SERVICO')
    .reduce((sum, line) => sum + line.amount, 0);
  const feeTotal = charge.lines
    .filter((line) => line.type === 'FEE')
    .reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{charge.accountName}</span>
          <span className="text-xs text-gray-600">período {charge.period}</span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[charge.status] ?? 'bg-gray-200 text-gray-700'}`}>
            {STATUS_LABEL[charge.status] ?? charge.status}
          </span>
          <span
            className={
              charge.channel === 'ASAAS'
                ? 'rounded bg-purple-100 px-1.5 py-0.5 text-xs font-medium text-purple-800'
                : 'rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700'
            }
          >
            {charge.channel === 'ASAAS' ? 'Asaas (+R$ 2,00)' : 'Canal próprio (taxa zero)'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(charge.total)}</span>
          {canManage && open && charge.channel === 'OWN' && <MarkPaidButton chargeId={charge.id} />}
          {canManage && open && <CancelButton chargeId={charge.id} />}
        </div>
      </div>

      <table className="mt-2 w-full text-xs">
        <tbody>
          {charge.lines.map((line) => (
            <tr key={line.id} className={line.type === 'FEE' ? 'text-purple-800' : 'text-gray-600'}>
              <td className="py-0.5 pr-2">
                {line.type === 'FEE' ? 'TAXA' : 'SERVIÇO'} — {line.description}
              </td>
              <td className="py-0.5 text-right">{formatMoney(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-gray-600">
        <span>
          Serviços: {formatMoney(serviceTotal)}
          {feeTotal > 0 && <> · Taxa: {formatMoney(feeTotal)}</>}
        </span>
        <span>
          Vencimento: {formatDate(charge.dueDate)}
          {charge.paidAt !== null && <> · Paga em {formatDate(charge.paidAt)}</>}
          {charge.asaasChargeId !== null && <> · {charge.asaasChargeId}</>}
        </span>
      </div>
    </div>
  );
}
