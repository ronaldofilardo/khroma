import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { tryAuthenticateRequest } from '@/server/authenticate';

/** Página inicial provisória da F1. Sem regra de negócio: só prova o token e o roteamento. */
export default async function HomePage() {
  const session = await tryAuthenticateRequest();

  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-2xl p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        KHROMA CRM
      </Heading>
      <Text tone="secondary">
        Fundação instalada. As fatias de identidade, licenciamento e cobrança entram nas próximas fases.
      </Text>

      {session !== null ? (
        <Stack
          gap="md"
          className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-[var(--space-4)]"
        >
          <Text variant="body-small">
            Sessão ativa: <strong>{session.email}</strong> (Papel: {session.role})
          </Text>
          <div>
            <Link
              href="/painel"
              className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[var(--space-4)] py-[var(--space-2)] font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              Acessar Painel de Gestão →
            </Link>
          </div>
        </Stack>
      ) : (
        <div>
          <Link
            href="/entrar"
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[var(--space-4)] py-[var(--space-2)] font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            Entrar no Sistema
          </Link>
        </div>
      )}

      <Text variant="body-small" tone="muted">
        <Link href="/privacidade" className="underline">
          Política de privacidade
        </Link>
        {' · '}
        <Link href="/termos" className="underline">
          Termos de uso
        </Link>
      </Text>
    </Stack>
  );
}
