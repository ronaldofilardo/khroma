import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';
import { PRIVACY_SECTIONS } from './privacidade-content';

export const metadata = { title: 'Política de Privacidade' };

/** Minuta (CF-01, CF-05). Revisão jurídica obrigatória antes de promover para VIGENTE. */
export default function PrivacyPage() {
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
