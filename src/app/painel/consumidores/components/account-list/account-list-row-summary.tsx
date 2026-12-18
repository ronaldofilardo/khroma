import type { AccountBadgeTone, AccountStatusBadge } from './account-status-summary';

const BADGE_TONE_CLASS: Readonly<Record<AccountBadgeTone, string>> = {
  active:
    'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  pending:
    'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  accent:
    'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
  danger:
    'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  muted:
    'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
};

export function AccountAssetOverview({
  equipmentCount,
  serviceCount,
  dueDay,
}: {
  readonly equipmentCount: number;
  readonly serviceCount: number;
  readonly dueDay: number;
}) {
  const isEmpty = equipmentCount === 0 && serviceCount === 0;
  const serviceLabel = serviceCount === 1 ? '1 serviço' : `${serviceCount} serviços`;

  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)]">
      {isEmpty ? (
        <span>0 itens</span>
      ) : (
        <>
          <span>{equipmentCount} equip.</span>
          <span aria-hidden>·</span>
          <span>{serviceLabel}</span>
        </>
      )}
      <span aria-hidden>·</span>
      <span>Vence dia {dueDay}</span>
    </div>
  );
}

export function AccountStatusBadges({
  badges,
}: {
  readonly badges: readonly AccountStatusBadge[];
}) {
  if (badges.length === 0) return null;

  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2">
      {badges.map((badge) => (
        <span
          key={badge.id}
          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${BADGE_TONE_CLASS[badge.tone]}`}
        >
          {badge.label}
        </span>
      ))}
    </div>
  );
}
