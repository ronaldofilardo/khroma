'use client';

import type { FC } from 'react';
import { Heading } from '@/design-system/typography/heading';
import type { AccountCardHeaderProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ActivationGroupDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ReportPaymentButton } from '../report-payment-button';
import { FirstBoletoButton } from '../first-boleto-button';
import { BulkEnableAssetsButton } from '../bulk-enable-assets-button';
import { DueDaySelector } from './DueDaySelector';

const STEP_BADGE: Readonly<Record<string, string>> = {
  SOLICITACAO: 'aguardando boleto',
  BOLETO_ENVIADO: 'boleto disponível — para pagar',
  PAGO_INFORMADO: 'pagamento informado — aguardando ativação',
  ATIVO: 'confirmado',
};

function GroupBadge({ group }: { readonly group: ActivationGroupDto }) {
  const tone = group.step === 'ATIVO' ? 'text-emerald-400' : 'text-amber-400';
  return (
    <span className="rounded bg-amber-500/15 border border-amber-500/40 px-2 py-1 text-xs font-semibold">
      <span className={tone}>{group.label}:</span>{' '}
      <span className="text-[var(--text-secondary)]">{STEP_BADGE[group.step] ?? group.step}</span>
    </span>
  );
}

export const AccountCardHeader: FC<AccountCardHeaderProps> = ({
  account,
  canManage,
  showAccountName = true,
}) => {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-2">
        {showAccountName && (
          <div className="flex flex-wrap items-center gap-2">
            <Heading as="h3" variant="h3" className="text-base font-semibold">
              {account.name}
            </Heading>
            <span className="rounded bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 text-xs font-medium text-blue-400">
              {account.kindLabel}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs">
            <span className="text-emerald-300 font-medium">Valor mensal a ser pago:</span>
            <strong className="text-sm font-bold text-emerald-400">
              {formatMoney(account.contractedTotal)}/mês
            </strong>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border-default)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            <span>Faturamento ativo (licenças ligadas):</span>
            <strong className={account.monthlyTotal > 0 ? "text-emerald-400 font-semibold" : "text-[var(--text-primary)]"}>
              {formatMoney(account.monthlyTotal)}/mês
            </strong>
          </div>

          {account.enabledWithoutPrice > 0 && (
            <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-1 text-xs font-medium text-amber-400">
              {account.enabledWithoutPrice} item(ns) ligado(s) sem preço vigente
            </span>
          )}

          {account.activationGroups.map((group) => (
            <span key={group.chargeId} className="flex items-center gap-2">
              <GroupBadge group={group} />
              {canManage && group.canReportPayment && (
                <ReportPaymentButton chargeId={group.chargeId} />
              )}
            </span>
          ))}

          {canManage && <BulkEnableAssetsButton account={account} />}
          {canManage && <FirstBoletoButton account={account} />}
        </div>
      </div>
      {canManage && <DueDaySelector account={account} />}
    </div>
  );
};
