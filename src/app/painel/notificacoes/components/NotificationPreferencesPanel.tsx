'use client';

import { useState, useTransition } from 'react';
import type { NotificationPreferenceDto } from '@/modules/notifications/domain/notification-types';
import { toggleNotificationMuteAction } from '../actions/notification-action';
import { Heading } from '@/design-system/typography/heading';

type NotificationPreferencesPanelProps = {
  readonly preferences: readonly NotificationPreferenceDto[];
};

/** Preferências de silenciamento — apenas Avisos (Pendências nunca podem ser silenciadas). */
export function NotificationPreferencesPanel({ preferences }: NotificationPreferencesPanelProps) {
  const [localState, setLocalState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(preferences.map((pref) => [pref.type, pref.muted])),
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function toggleType(pref: NotificationPreferenceDto): void {
    const nextMuted = !(localState[pref.type] ?? pref.muted);
    setStatusMessage('');
    startTransition(async () => {
      const result = await toggleNotificationMuteAction(pref.type, nextMuted);
      if (result.ok) {
        setLocalState((prev) => ({ ...prev, [pref.type]: nextMuted }));
      }
      setStatusMessage(result.message);
    });
  }

  return (
    <section
      aria-label="Preferências de silenciamento de avisos"
      className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
    >
      <div className="space-y-1">
        <Heading as="h2" variant="card">
          Silenciar tipos de aviso
        </Heading>
        <p className="text-xs text-[var(--text-secondary)]">
          Pendências obrigatórias não podem ser silenciadas e permanecem ativas até a resolução.
        </p>
      </div>

      {preferences.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          Nenhum tipo de aviso configurável disponível para o seu perfil.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {preferences.map((pref) => {
            const muted = localState[pref.type] ?? pref.muted;
            return (
              <li key={pref.type} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm text-[var(--text-primary)]">{pref.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!muted}
                  aria-label={`Receber aviso: ${pref.label}`}
                  disabled={isPending}
                  onClick={() => toggleType(pref)}
                  className="inline-flex h-7 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-inset)] disabled:opacity-60"
                >
                  {muted ? 'Silenciado' : 'Ativo'}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {statusMessage && (
        <p aria-live="polite" className="text-xs text-[var(--text-secondary)]">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
