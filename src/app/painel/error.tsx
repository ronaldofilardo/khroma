'use client';

import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';

type PainelErrorProps = {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
};

/** Erro isolado ao conteúdo do painel: mantém sidebar e header funcionais. */
export default function PainelError({ error, reset }: PainelErrorProps) {
  return (
    <section className="mx-auto flex max-w-lg flex-col gap-[var(--space-4)] rounded-[var(--radius-lg)] border border-[var(--status-danger-border)] bg-[var(--surface-card)] p-[var(--space-6)] shadow-sm">
      <Heading as="h1" variant="h2">
        Não foi possível carregar esta tela
      </Heading>
      <Text tone="secondary">
        Ocorreu uma falha inesperada ao exibir os dados. Tente novamente; se continuar, informe o
        código abaixo ao suporte.
      </Text>

      {error.digest !== undefined && (
        <Text variant="body-small" tone="muted">
          Código: {error.digest}
        </Text>
      )}

      <div className="flex flex-wrap gap-[var(--space-3)]">
        <Button type="button" onClick={reset}>
          Tentar novamente
        </Button>
        <Link
          href="/painel"
          className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-default)] px-[var(--space-4)] py-[var(--space-2)] text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
        >
          Voltar ao painel
        </Link>
      </div>
    </section>
  );
}
