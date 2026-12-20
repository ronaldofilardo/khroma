'use client';

import { formatMoney } from '@/lib/format';
import type { ChargeDto } from '@/app/painel/financeiro/dto';
import { ChargeActions } from './charge-action-buttons';
import { ActivationStepBadge, ChannelBadge, StatusBadge } from './charge-badges';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function ChargeLines({ lines }: { readonly lines: ChargeDto['lines'] }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
          <table className="mt-2 w-full text-xs">
      <tbody>
        {lines.map((line) => (
          <tr key={line.id} className={line.type === 'FEE' ? 'text-[var(--text-secondary)]' : 'text-[var(--color-text-secondary)]'}>
            <td className="py-0.5 pr-2">
              {line.type === 'FEE' ? 'TAXA' : line.type === 'COMODATO' ? 'COMODATO' : 'SERVIÇO'} — {line.description}
            </td>
            <td className="py-0.5 text-right">{formatMoney(line.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
</div>
  );
}

function ChargeTotals({ charge }: { readonly charge: ChargeDto }) {
  const serviceTotal = charge.lines
    .filter((line) => line.type === 'SERVICO')
    .reduce((sum, line) => sum + line.amount, 0);
  const comodatoTotal = charge.lines
    .filter((line) => line.type === 'COMODATO')
    .reduce((sum, line) => sum + line.amount, 0);
  const feeTotal = charge.lines
    .filter((line) => line.type === 'FEE')
    .reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
      <span>
        Serviços: {formatMoney(serviceTotal)}
        {comodatoTotal > 0 && <> · Comodato: {formatMoney(comodatoTotal)}</>}
        {feeTotal > 0 && <> · Taxa: {formatMoney(feeTotal)}</>}
      </span>
      <span>
        Vencimento: {formatDate(charge.dueDate)}
        {charge.boletoReference && <> · Ref: <strong className="font-mono">{charge.boletoReference}</strong></>}
        {charge.paidAt !== null && <> · Paga em {formatDate(charge.paidAt)}</>}
        {charge.asaasChargeId !== null && <> · {charge.asaasChargeId}</>}
      </span>
    </div>
  );
}

export function ChargeCard({ charge, canManage }: { readonly charge: ChargeDto; readonly canManage: boolean }) {
  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{charge.accountName}</span>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {charge.installmentLabel ? charge.installmentLabel : `período ${charge.period}`}
          </span>
          <StatusBadge status={charge.status} />
          <ChannelBadge channel={charge.channel} />
          {charge.isSandbox && (
            <span className="rounded bg-[var(--status-warning-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-warning-text)]">
              SANDBOX
            </span>
          )}
          <ActivationStepBadge step={charge.activationStep} />
          {charge.hasComodato && (
            <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
              Licença + Comodato
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(charge.total)}</span>
          <ChargeActions charge={charge} canManage={canManage} />
        </div>
      </div>

      <ChargeLines lines={charge.lines} />
      <ChargeTotals charge={charge} />
    </div>
  );
}
