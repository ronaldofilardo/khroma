'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { PolicyDto } from '@/app/painel/configuracoes/dto';
import { PolicyCreateForm } from './policy-create-form';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function PolicySection({ policies }: { readonly policies: readonly PolicyDto[] }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Parâmetros de Inadimplência
      </Heading>
      <Text tone="secondary" className="mb-4">
        Dias de tolerância e de bloqueio calibrados pelo SUPORTE. Cada alteração gera uma nova
        versão com vigência — o histórico permanece.
      </Text>

      <div className="mb-6 flex flex-col gap-3">
        {policies.length === 0 ? (
          <Text tone="muted">Nenhuma política cadastrada ainda.</Text>
        ) : (
          policies.map((policy) => (
            <div
              key={policy.id}
              className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  Versão {policy.version} — bloqueio após {policy.blockAfterDays} dia(s) ·
                  tolerância de {policy.toleranceDays} dia(s)
                </span>
                <span
                  className={
                    policy.vigent
                      ? 'rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-xs text-[var(--status-active-text)]'
                      : 'rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-xs text-[var(--color-text-primary)]'
                  }
                >
                  {policy.vigent ? 'Vigente' : 'Substituída'}
                </span>
              </div>
              <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
                Vigência: {formatDate(policy.validFrom)} →{' '}
                {policy.validTo === null ? 'aberta' : formatDate(policy.validTo)}
              </div>
            </div>
          ))
        )}
      </div>

      <PolicyCreateForm />
    </div>
  );
}
