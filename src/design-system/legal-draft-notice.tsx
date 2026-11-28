import { Text } from '@/design-system/typography/text';

/**
 * Aviso de rascunho jurídico (DoD §4.1, R-38).
 * Remover só quando a revisão jurídica aprovar o texto.
 */
export function LegalDraftNotice() {
  return (
    <div
      role="note"
      className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-[var(--space-4)]"
    >
      <Text variant="body-small" tone="secondary">
        Rascunho para revisão jurídica. Dados do controlador, encarregado e contratos de operadores
        serão preenchidos antes da publicação.
      </Text>
    </div>
  );
}
