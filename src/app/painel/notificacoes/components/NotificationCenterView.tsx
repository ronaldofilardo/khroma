'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import {
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
  type NotificationCountsDto,
  type NotificationKind,
  type NotificationPreferenceDto,
  type NotificationSummaryDto,
} from '@/modules/notifications/domain/notification-types';
import { markAllAvisosReadAction, refreshNotificationsAction } from '../actions/notification-action';
import { NotificationRow } from './NotificationRow';
import { NotificationPreferencesPanel } from './NotificationPreferencesPanel';

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  ESTOQUE: 'Estoque', LICENCA: 'Licença', LEADS: 'Leads',
  FINANCEIRO: 'Financeiro', LOCALIZACAO: 'Localização', CONTA: 'Conta',
};

type NotificationCenterViewProps = {
  readonly activeKind: NotificationKind;
  readonly activeCategory?: NotificationCategory;
  readonly counts: NotificationCountsDto;
  readonly entries: readonly NotificationSummaryDto[];
  readonly nextCursor: string | null;
  readonly preferences: readonly NotificationPreferenceDto[];
};

function buildHref(kind: NotificationKind, category?: NotificationCategory, cursor?: string): string {
  const params = new URLSearchParams({ tab: kind });
  if (category) params.set('category', category);
  if (cursor) params.set('cursor', cursor);
  return `/painel/notificacoes?${params.toString()}`;
}

export function NotificationCenterView({
  activeKind, activeCategory, counts, entries, nextCursor, preferences,
}: NotificationCenterViewProps) {
  const router = useRouter();
  const [showPrefs, setShowPrefs] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();

  function triggerRefresh(): void {
    startTransition(async () => {
      const result = await refreshNotificationsAction();
      setFeedback(result.message ?? '');
      router.refresh();
    });
  }

  function triggerMarkAllRead(): void {
    startTransition(async () => {
      const result = await markAllAvisosReadAction();
      setFeedback(result.message ?? '');
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Central de Notificações</h1>
          <p className="text-sm text-[var(--text-secondary)]">Pendências exigem ação; avisos lidos ficam visíveis por 30 dias.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={triggerRefresh} disabled={isPending} aria-busy={isPending} className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-60">Atualizar</button>
          {activeKind === 'AVISO' && counts.unreadAvisoCount > 0 && (
            <button type="button" onClick={triggerMarkAllRead} disabled={isPending} className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-60">Marcar avisos como lidos</button>
          )}
          <button type="button" onClick={() => setShowPrefs((prev) => !prev)} aria-expanded={showPrefs} className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-inset)]">Preferências</button>
        </div>
      </header>
      {feedback && <p aria-live="polite" className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
      {showPrefs && <NotificationPreferencesPanel preferences={preferences} />}
      <nav aria-label="Tipo de notificação" className="flex flex-wrap items-center gap-2">
        <Link href={buildHref('PENDENCIA', activeCategory)} className={clsx('rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium', activeKind === 'PENDENCIA' ? 'border-[var(--accent-brand)] bg-[var(--accent-brand-subtle)] text-[var(--text-primary)]' : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)]')}>Pendências ({counts.pendingCount})</Link>
        <Link href={buildHref('AVISO', activeCategory)} className={clsx('rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium', activeKind === 'AVISO' ? 'border-[var(--accent-brand)] bg-[var(--accent-brand-subtle)] text-[var(--text-primary)]' : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)]')}>Avisos ({counts.unreadAvisoCount})</Link>
      </nav>
      <div aria-label="Filtro por assunto" className="flex flex-wrap items-center gap-1.5">
        <Link href={buildHref(activeKind)} className={clsx('rounded border px-2.5 py-1 text-xs font-medium', !activeCategory ? 'border-[var(--accent-brand)] text-[var(--text-primary)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]')}>Todos</Link>
        {NOTIFICATION_CATEGORIES.map((category) => (
          <Link key={category} href={buildHref(activeKind, category)} className={clsx('rounded border px-2.5 py-1 text-xs font-medium', activeCategory === category ? 'border-[var(--accent-brand)] text-[var(--text-primary)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]')}>{CATEGORY_LABELS[category]}</Link>
        ))}
      </div>
      {entries.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">Nenhuma notificação nesta visualização.</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Use Atualizar para verificar novamente.</p>
        </div>
      ) : (
        <ul className="space-y-3">{entries.map((entry) => <NotificationRow key={entry.recipientId} entry={entry} />)}</ul>
      )}
      {nextCursor && (
        <div className="flex justify-center"><Link href={buildHref(activeKind, activeCategory, nextCursor)} className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]">Carregar mais</Link></div>
      )}
    </div>
  );
}
