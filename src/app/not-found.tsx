import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

export const metadata = { title: 'Página não encontrada — KHROMA CRM' };

/** Página 404 (F6): rota inexistente vira tela amigável, nunca erro padrão do Next. */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[var(--space-4)] p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Página não encontrada
      </Heading>
      <Text tone="secondary">
        O endereço acessado não existe ou foi movido. Verifique a URL ou volte ao início.
      </Text>
      <div className="flex flex-wrap gap-[var(--space-3)]">
        <Link
          href="/"
          className="inline-flex items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[var(--space-4)] py-[var(--space-2)] text-base font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
        >
          Voltar ao início
        </Link>
        <Link
          href="/entrar"
          className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-[var(--space-4)] py-[var(--space-2)] text-base font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)]"
        >
          Entrar
        </Link>
      </div>
    </main>
  );
}
