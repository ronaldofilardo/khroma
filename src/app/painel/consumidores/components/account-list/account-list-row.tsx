import Link from 'next/link';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { AccountAssetOverview, AccountStatusBadges } from './account-list-row-summary';
import { summarizeAccountOperationalStatus } from './account-status-summary';
import { LogicalSignalBadge } from '@/design-system/feedback/logical-signal-badge';

export function AccountListRow({
  account,
  canReadBilling = true,
}: {
  readonly account: AccountDto;
  readonly canReadBilling?: boolean;
}) {
  const summary = summarizeAccountOperationalStatus(account);

  return (
    <Link
      href={`/painel/consumidores/${account.id}`}
      className="group flex flex-col rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-strong)]"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-52">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {account.name}
            </span>
            <span className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
              {account.kindLabel}
            </span>
          </div>
          <AccountAssetOverview
            equipmentCount={summary.equipmentCount}
            serviceCount={summary.serviceCount}
            dueDay={account.dueDay}
          />
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          {canReadBilling && (
            <>
              <div className="text-right">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Contratado
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {formatMoney(account.contractedTotal)}
                  <span className="text-xs font-normal text-[var(--text-muted)]">/mês</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Faturando
                </div>
                <div
                  className={
                    account.monthlyTotal > 0
                      ? 'text-sm font-semibold text-[var(--status-active-text)]'
                      : 'text-sm font-semibold text-[var(--text-primary)]'
                  }
                >
                  {formatMoney(account.monthlyTotal)}
                  <span className="text-xs font-normal text-[var(--text-muted)]">/mês</span>
                </div>
              </div>
            </>
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
          >
            <path d="M6 3.5L10.5 8L6 12.5" />
          </svg>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2 empty:hidden">
        {account.logicalSignal && (
          <LogicalSignalBadge
            status={account.logicalSignal.status}
            lastPulseAt={account.logicalSignal.lastPulseAt}
            hideWhenInactive
          />
        )}
        <AccountStatusBadges badges={summary.badges} />
      </div>
    </Link>
  );
}
