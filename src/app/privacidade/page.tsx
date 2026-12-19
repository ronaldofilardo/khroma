import { redirect } from 'next/navigation';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';
import { tryAuthenticateRequest } from '@/server/authenticate';
import { PRIVACY_SECTIONS } from './privacidade-content';

export const metadata = { title: 'Política de Privacidade' };
export const dynamic = 'force-dynamic';

/** Rota privada: exige sessão autenticada. */
export default async function PrivacyPage() {
  const session = await tryAuthenticateRequest();
  if (session === null) redirect('/entrar');

  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-3xl p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Política de Privacidade
      </Heading>
      <LegalDraftNotice />
      {PRIVACY_SECTIONS.map((section) => (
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
