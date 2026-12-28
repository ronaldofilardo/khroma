import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';
import { PRIVACY_SECTIONS } from './privacidade-content';

export const metadata = { title: 'Política de Privacidade' };

/** Rota pública estática (LGPD: transparência prévia à coleta de dados). */
export default function PrivacyPage() {

  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-3xl p-6 sm:p-[var(--space-12)]">
      <Link
        href="/"
        className="text-sm font-medium text-[var(--accent-brand-text)] hover:underline"
      >
        Voltar ao início
      </Link>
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
