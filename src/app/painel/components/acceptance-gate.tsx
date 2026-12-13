import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { AcceptanceForm } from '@/app/painel/components/acceptance-form';
import type { CurrentLegalVersion } from '@/modules/compliance/domain/acceptance-rules';

/** Bloqueia o painel até o aceite das versões vigentes (Fase 4). */
export function AcceptanceGate({ documents }: { readonly documents: readonly CurrentLegalVersion[] }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
      <div>
        <Heading as="h1" variant="h2">Aceite os termos para continuar</Heading>
        <Text tone="secondary" className="mt-1">
          Os termos de uso e a política de privacidade foram publicados ou atualizados. Leia e aceite para usar a plataforma.
        </Text>
      </div>

      {documents.map((document) => (
        <section key={document.id} className="flex flex-col gap-2">
          <Heading as="h2" variant="h3">{document.title} (versão {document.version})</Heading>
          <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] p-4 text-sm">
            {document.content}
          </div>
        </section>
      ))}

      <AcceptanceForm versionIds={documents.map((document) => document.id)} />
    </div>
  );
}
