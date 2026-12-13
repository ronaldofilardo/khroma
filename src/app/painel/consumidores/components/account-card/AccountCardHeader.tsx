'use client';

import type { FC } from 'react';
import { Heading } from '@/design-system/typography/heading';
import type { AccountCardHeaderProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ActivationGroupDto } from '@/app/painel/consumidores/dto';
import { ReportPaymentButton } from '../report-payment-button';
import { FirstBoletoButton } from '../first-boleto-button';
import { BulkEnableAssetsButton } from '../bulk-enable-assets-button';
import { DueDaySelector } from './DueDaySelector';
import { AccountFinancialOverview } from './AccountFinancialOverview';

const STEP_BADGE: Readonly<Record<string, string>> = {
  SOLICITACAO: 'aguardando boleto',
  BOLETO_ENVIADO: 'boleto disponível — para pagar',
  PAGO_INFORMADO: 'pagamento informado — aguardando ativação',
  ATIVO: 'confirmado',
};

function GroupBadge({ group }: { readonly group: ActivationGroupDto }) {
  const tone = group.step === 'ATIVO' ? 'text-[var(--status-active-text)]' : 'text-[var(--status-pending-text)]';
  return (
    <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 text-xs font-semibold">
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
            <span className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-info-text)]">
              {account.kindLabel}
            </span>
          </div>
        )}

        <AccountFinancialOverview account={account} canManage={canManage} />

        <div className="flex flex-wrap items-center gap-2">
          {account.enabledWithoutPrice > 0 && (
            <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 text-xs font-medium text-[var(--status-pending-text)]">
              {account.enabledWithoutPrice} item(ns) ligado(s) sem preço vigente
            </span>
          )}

          {account.activationGroups.map((group) => (
            <span key={group.chargeId} className="flex items-center gap-2">
              <GroupBadge group={group} />
              {canManage && group.canReportPayment && <ReportPaymentButton chargeId={group.chargeId} />}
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
