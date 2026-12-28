'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/design-system/primitives/badge';
import type { NotificationCategory } from '@/modules/notifications/domain/notification-types';
import type { NotificationDisplayGroup } from '@/modules/notifications/domain/notification-grouping-rules';
import { Heading } from '@/design-system/typography/heading';

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  ESTOQUE: 'Estoque',
  LICENCA: 'Licença',
  LEADS: 'Leads',
  FINANCEIRO: 'Financeiro',
  LOCALIZACAO: 'Localização',
  CONTA: 'Conta',
};

type NotificationGroupCardProps = {
  readonly group: NotificationDisplayGroup;
};

const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

/** Card-resumo colapsável para pendências agrupadas do mesmo tipo e origem. */
export function NotificationGroupCard({ group }: NotificationGroupCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <li className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="warning" size="xs">Pendência</Badge>
            <Badge tone="neutral" size="xs">{CATEGORY_LABELS[group.primary.category]}</Badge>
            <Badge tone="brand" size="xs">{group.items.length} pendentes</Badge>
          </div>
          <Heading as="h3" variant="card">{group.groupTitle}</Heading>
          <p className="text-sm text-[var(--text-secondary)]">{group.groupSummary}</p>
          <p className="text-xs text-[var(--text-muted)]">{formatDateTime(group.primary.createdAt)}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-inset)]"
          >
            {expanded ? 'Ocultar itens' : `Ver itens (${group.items.length})`}
          </button>
          <Link
            href={group.primary.href}
            className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-transparent bg-[var(--accent-brand)] px-3 text-xs font-medium text-[var(--accent-brand-contrast)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
          >
            Abrir
          </Link>
        </div>
      </div>

      {expanded && (
        <ul className="mt-3 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3">
          {group.items.map((entry) => (
            <li key={entry.recipientId} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">{entry.title}</p>
                <p className="text-xs text-[var(--text-secondary)]">{entry.body}</p>
              </div>
              <span className="shrink-0 text-xs text-[var(--text-muted)]">{formatDateTime(entry.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
