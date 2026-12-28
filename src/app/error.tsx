'use client';

import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { KhromaBrandMark } from '@/design-system/primitives/khroma-brand-mark';

type ErrorPageProps = {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
};

/**
 * Erro de renderização (F6): mensagem amigável, sem vazar detalhe interno.
 * O `digest` (quando existente) é exibido apenas para apontar o caso ao suporte.
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-[var(--space-4)] p-6 sm:p-[var(--space-12)]">
      <KhromaBrandMark size="sm" className="mb-2" />
      <Heading as="h1" variant="h1">
        Algo deu errado
      </Heading>
      <Text tone="secondary">
        Não foi possível processar sua solicitação. Tente novamente; se o problema persistir,
        contate o suporte informando o código abaixo.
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
          href="/"
          className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-[var(--space-4)] py-[var(--space-2)] text-base font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)]"
        >
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
