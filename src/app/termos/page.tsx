import { redirect } from 'next/navigation';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';
import { tryAuthenticateRequest } from '@/server/authenticate';
import { TERMS_SECTIONS } from './termos-content';

export const metadata = { title: 'Termos de Uso' };
export const dynamic = 'force-dynamic';

/** Rota privada: exige sessão autenticada. */
export default async function TermsPage() {
  const session = await tryAuthenticateRequest();
  if (session === null) redirect('/entrar');

  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-3xl p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Termos de Uso
      </Heading>
      <LegalDraftNotice />
      {TERMS_SECTIONS.map((section) => (
        <Stack key={section.heading} gap="sm">
          <Heading as="h2" variant="h3">
            {section.heading}
          </Heading>
          <Text tone="secondary">{section.body}</Text>
        </Stack>
      ))}
    </Stack>
  );
}
