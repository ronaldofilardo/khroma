'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Badge } from '@/design-system/primitives/badge';
import type {
  NotificationCategory,
  NotificationSummaryDto,
} from '@/modules/notifications/domain/notification-types';
import { markNotificationReadAction } from '../actions/notification-action';
import { Heading } from '@/design-system/typography/heading';

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  ESTOQUE: 'Estoque',
  LICENCA: 'Licença',
  LEADS: 'Leads',
  FINANCEIRO: 'Financeiro',
  LOCALIZACAO: 'Localização',
  CONTA: 'Conta',
};

type NotificationRowProps = {
  readonly entry: NotificationSummaryDto;
};

/** Linha individual da Central de Notificações com deep-link exato. */
export function NotificationRow({ entry }: NotificationRowProps) {
  const [isPending, startTransition] = useTransition();
  const [markedRead, setMarkedRead] = useState(entry.readAt !== null);
  const isPendencia = entry.kind === 'PENDENCIA';
  const showMarkRead = !isPendencia && !markedRead;

  function triggerMarkRead(): void {
    startTransition(async () => {
      const result = await markNotificationReadAction(entry.recipientId);
      if (result.ok) setMarkedRead(true);
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isPendencia ? 'warning' : 'notice'} size="xs">
            {isPendencia ? 'Pendência' : 'Aviso'}
          </Badge>
          <Badge tone="neutral" size="xs">
            {CATEGORY_LABELS[entry.category]}
          </Badge>
          {entry.groupCount > 1 && (
            <Badge tone="brand" size="xs">
              {entry.groupCount} registros
            </Badge>
          )}
          {!isPendencia && markedRead && (
            <span className="text-xs text-[var(--text-muted)]">Lido</span>
          )}
        </div>
        <Heading as="h3" variant="card">{entry.title}</Heading>
        <p className="text-sm text-[var(--text-secondary)]">{entry.body}</p>
        <p className="text-xs text-[var(--text-muted)]">
          {new Date(entry.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {showMarkRead && (
          <button
            type="button"
            disabled={isPending}
            aria-busy={isPending}
            onClick={triggerMarkRead}
            className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-inset)] disabled:opacity-60"
          >
            Marcar lido
          </button>
        )}
        <Link
          href={entry.href}
          className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-transparent bg-[var(--accent-brand)] px-3 text-xs font-medium text-[var(--accent-brand-contrast)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
        >
          Abrir
        </Link>
      </div>
    </li>
  );
}
