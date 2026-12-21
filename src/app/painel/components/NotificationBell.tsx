'use client';

import Link from 'next/link';
import { useNotificationCount } from '@/app/painel/hooks/use-notification-count';

type NotificationBellProps = {
  readonly initialCount: number;
};

/** Sino de notificações no cabeçalho com badge semântico e foco visível. */
export function NotificationBell({ initialCount }: NotificationBellProps) {
  const totalCount = useNotificationCount(initialCount);
  const label = totalCount > 0
    ? `Central de notificações (${totalCount} pendentes ou não lidas)`
    : 'Central de notificações';
  const badgeText = totalCount > 99 ? '99+' : String(totalCount);

  return (
    <Link
      href="/painel/notificacoes"
      aria-label={label}
      className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
    >
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth={1.6}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0m6 0H9"
        />
      </svg>
      {totalCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full border border-[var(--surface-card)] bg-[var(--accent-brand)] px-1 text-[10px] font-bold leading-[16px] text-[var(--accent-brand-contrast)]"
        >
          {badgeText}
        </span>
      )}
    </Link>
  );
}
