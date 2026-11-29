import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { TransferForm, type ManagerOption } from './transfer-form';

export function TransferSection({ managers }: { readonly managers: readonly ManagerOption[] }) {
  if (managers.length < 2) {
    return null;
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)] md:col-span-2">
      <Heading as="h2" variant="h3" className="mb-2">
        Transferência de Carteira entre Gestores
      </Heading>
      <Text variant="body-small" tone="secondary" className="mb-4">
        Transfere atômica e irreversivelmente todos os Integradores de um Gestor em saída para outro
        Gestor, preservando contratos, IDs e histórico com registro em AuditLog. Origem e destino
        precisam ser Gestores ativos e distintos.
      </Text>

      <TransferForm managers={managers} />
    </div>
  );
}
