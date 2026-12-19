import Link from 'next/link';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { AccountAssetOverview, AccountStatusBadges } from './account-list-row-summary';
import { summarizeAccountOperationalStatus } from './account-status-summary';
import { XeqmateSignalBadge } from '@/design-system/feedback/xeqmate-signal-badge';

export function AccountListRow({ account }: { readonly account: AccountDto }) {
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
            <span className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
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
          <div className="text-right">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Contratado
            </div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              {formatMoney(account.contractedTotal)}
              <span className="text-[10px] font-normal text-[var(--text-muted)]">/mês</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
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
              <span className="text-[10px] font-normal text-[var(--text-muted)]">/mês</span>
            </div>
          </div>
          <span
            aria-hidden
            className="text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
          >
            →
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2 empty:hidden">
        {account.xeqmateSignal && (
          <XeqmateSignalBadge
            status={account.xeqmateSignal.status}
            lastPulseAt={account.xeqmateSignal.lastPulseAt}
            hideWhenInactive
          />
        )}
        <AccountStatusBadges badges={summary.badges} />
      </div>
    </Link>
  );
}
