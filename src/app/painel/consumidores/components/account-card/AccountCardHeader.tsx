'use client';

import type { FC } from 'react';
import { Heading } from '@/design-system/typography/heading';
import type { AccountCardHeaderProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ActivationGroupDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ReportPaymentButton } from '../report-payment-button';
import { GenerateAsaasBoletoButton } from '../generate-asaas-boleto-button';
import { BulkEnableAssetsButton } from '../bulk-enable-assets-button';
import { DueDaySelector } from './DueDaySelector';
import { AccountFinancialOverview } from './AccountFinancialOverview';
import { LogicalSignalBadge } from '@/design-system/feedback/logical-signal-badge';

const STEP_BADGE: Readonly<Record<string, string>> = {
  SOLICITACAO: 'aguardando boleto',
  BOLETO_ENVIADO: 'boleto disponível — para pagar',
  PAGO_INFORMADO: 'pagamento informado — aguardando ativação',
  ATIVO: 'confirmado',
};

function GroupBadge({
  group,
  canReadBilling,
}: {
  readonly group: ActivationGroupDto;
  readonly canReadBilling: boolean;
}) {
  const tone = group.step === 'ATIVO' ? 'text-[var(--status-active-text)]' : 'text-[var(--status-pending-text)]';
  const showBoletoMeta = canReadBilling && (group.step === 'BOLETO_ENVIADO' || group.step === 'PAGO_INFORMADO');
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 text-xs font-semibold">
      <span className={tone}>{group.label}:</span>
      <span className="text-[var(--text-secondary)]">{STEP_BADGE[group.step] ?? group.step}</span>
      {showBoletoMeta && group.totalAmount != null && (
        <span className="font-mono text-[var(--text-primary)]">· {formatMoney(group.totalAmount)}</span>
      )}
      {showBoletoMeta && group.dueDate && (
        <span className="text-xs font-normal text-[var(--text-secondary)]">
          · Venc. {new Date(group.dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
        </span>
      )}
      {showBoletoMeta && group.boletoReference && (
        <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
          Ref: {group.boletoReference}
        </span>
      )}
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

        {canManage && <AccountFinancialOverview account={account} canManage={canManage} />}

        <div className="flex flex-wrap items-center gap-2">
          {account.logicalSignal && (
            <LogicalSignalBadge
              status={account.logicalSignal.status}
              lastPulseAt={account.logicalSignal.lastPulseAt}
            />
          )}
          {account.enabledWithoutPrice > 0 && (
            <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 text-xs font-medium text-[var(--status-pending-text)]">
              {account.enabledWithoutPrice} item(ns) ligado(s) sem preço vigente
            </span>
          )}

          {account.activationGroups.map((group) => (
            <span key={group.chargeId} className="flex flex-wrap items-center gap-2">
              <GroupBadge group={group} canReadBilling={canManage} />
              {canManage && (group.step === 'BOLETO_ENVIADO' || group.step === 'PAGO_INFORMADO') && (
                <GenerateAsaasBoletoButton
                  chargeId={group.chargeId}
                  asaasChargeId={group.asaasChargeId}
                  asaasInvoiceUrl={group.asaasInvoiceUrl}
                  canGenerate={group.step === 'BOLETO_ENVIADO'}
                />
              )}
              {canManage && group.canReportPayment && <ReportPaymentButton chargeId={group.chargeId} />}
            </span>
          ))}

          {canManage && <BulkEnableAssetsButton account={account} />}
        </div>
      </div>
      {canManage && <DueDaySelector account={account} />}
    </div>
  );
};
