'use client';

import { useNavDrawer } from '@/app/painel/components/nav-drawer-context';
import { PainelAccountMenu } from '@/app/painel/components/painel-account-menu';
import { NotificationBell } from '@/app/painel/components/NotificationBell';
import { ReportErrorButton } from '@/app/painel/components/ReportErrorButton';
import { Badge } from '@/design-system/primitives/badge';

type PainelHeaderProps = {
  readonly userEmail: string;
  readonly userRole: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
  readonly initialNotificationCount?: number;
};

export function formatRoleBadge(role: string): string {
  if (role === 'SUPORTE') return 'Suporte Global';
  if (role === 'GESTOR') return 'Gestor Regional';
  if (role === 'COORDENADOR') return 'Coordenador';
  if (role === 'INTEGRADOR') return 'Integrador';
  if (role === 'FUNCIONARIO') return 'Funcionário';
  if (role === 'ESTOQUISTA') return 'Estoquista';
  if (role === 'PROCESSADOR') return 'Processador';
  return role;
}

export function PainelHeader({
  userEmail,
  userRole,
  organizationName,
  isDistributor,
  initialNotificationCount = 0,
}: PainelHeaderProps) {
  const roleLabel = formatRoleBadge(userRole);
  const { isOpen, toggle } = useNavDrawer();

  return (
    <header className="khroma-painel-header sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3 md:px-6">
      <div className="flex min-w-0 items-center gap-2 md:gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={isOpen}
          aria-controls="painel-nav"
          className="pointer-fine:lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-inset)]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5} aria-hidden="true">
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
          {organizationName ?? 'KHROMA CRM'}
        </span>

        <span className="hidden sm:inline-flex pointer-fine:lg:hidden shrink-0 items-center gap-1.5">
          <Badge tone="neutral">{roleLabel}</Badge>
          {isDistributor && (
            <Badge tone="notice" size="xs">
              Distribuidor
            </Badge>
          )}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        <ReportErrorButton />
        <NotificationBell initialCount={initialNotificationCount} />
        <PainelAccountMenu userEmail={userEmail} />
      </div>
    </header>
  );
}
