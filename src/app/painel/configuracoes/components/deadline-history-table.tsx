'use client';

import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import { Text } from '@/design-system/typography/text';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

/** Histórico e vigência atual das configurações de prazos do fechamento. */
export function DeadlineHistoryTable({
  deadlines,
}: {
  readonly deadlines: readonly DeadlineConfigDto[];
}) {
  if (deadlines.length === 0) {
    return <Text tone="muted">Nenhuma configuração de prazo cadastrada ainda.</Text>;
  }

  return (
    <div className="flex flex-col gap-2">
      {deadlines.map((entry) => (
        <div
          key={entry.id}
          className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              Versão {entry.version} — contestação: {entry.contestationDays} dia(s) ·
              antecedência mínima: {entry.minDaysBeforeDue} dia(s)
            </span>
            <span
              className={
                entry.vigent
                  ? 'rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-xs text-[var(--status-active-text)]'
                  : 'rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-xs text-[var(--color-text-primary)]'
              }
            >
              {entry.vigent ? 'Vigente' : 'Substituída'}
            </span>
          </div>
          <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Vigência: {formatDate(entry.validFrom)} →{' '}
            {entry.validTo === null ? 'aberta' : formatDate(entry.validTo)}
          </div>
        </div>
      ))}
    </div>
  );
}
