import Link from 'next/link';
import type { ReactNode } from 'react';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';

export function AccountPageBreadcrumb({
  accountName,
  kindLabel,
  editAction,
}: {
  readonly accountName: string;
  readonly kindLabel: string;
  readonly editAction?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
      <nav aria-label="Você está aqui" className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <Link href="/painel" className="hover:text-[var(--text-primary)] transition-colors">
          Painel
        </Link>
        <KhromaChevron className="text-[var(--text-muted)]" />
        <Link href="/painel/consumidores" className="hover:text-[var(--text-primary)] transition-colors">
          Clientes
        </Link>
        <KhromaChevron className="text-[var(--text-muted)]" />
        <span className="font-semibold text-[var(--text-primary)]">{accountName}</span>
        <span className="ml-1 rounded border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
          {kindLabel}
        </span>
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        {editAction}
        <Link
          href="/painel/consumidores"
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
          <span>Voltar para Clientes</span>
        </Link>
      </div>
    </div>
  );
}
