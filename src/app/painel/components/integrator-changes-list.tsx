'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { IntegratorChangeDto } from '@/modules/hierarchy/server/integrator-changes-read';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR');
}

/** Histórico cronológico de alterações de produtos, serviços e licenças do integrador. */
export function IntegratorChangesList({
  changes,
  title = 'Histórico de Alterações (Produtos, Serviços e Licenças)',
}: {
  readonly changes: readonly IntegratorChangeDto[];
  readonly title?: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        {title}
      </Heading>

      {changes.length === 0 ? (
        <Text tone="muted">Nenhuma alteração de produtos ou licenças registrada recentemente.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Data/Hora</th>
                <th className="py-2 pr-3">Integrador</th>
                <th className="py-2 pr-3">Alteração</th>
                <th className="py-2 pr-3">Entidade</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((entry) => (
                <tr key={entry.id} className="border-b border-[var(--color-border-subtle)]">
                  <td className="py-2 pr-3 whitespace-nowrap text-[var(--color-text-secondary)]">
                    {formatDateTime(entry.createdAt)}
                  </td>
                  <td className="py-2 pr-3 font-medium">{entry.organizationName}</td>
                  <td className="py-2 pr-3">{entry.actionLabel}</td>
                  <td className="py-2 pr-3 text-[var(--color-text-secondary)]">{entry.entityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
