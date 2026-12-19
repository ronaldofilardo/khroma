import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { AcceptanceReportRow } from '@/modules/compliance/domain/acceptance-rules';
import { LEGAL_DOCUMENT_TYPE_OPTIONS } from './legal-doc-options';

const TYPE_LABEL: Readonly<Record<string, string>> = Object.fromEntries(
  LEGAL_DOCUMENT_TYPE_OPTIONS.map((option) => [option.value, option.label]),
);

/** Relatório de situação de aceites por perfil para o SUPORTE. */
export function AcceptanceReportSection({ rows }: { readonly rows: readonly AcceptanceReportRow[] }) {
  const pendingCount = rows.filter((row) => row.pendingTypes.length > 0).length;
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
      <div className="mb-4 flex flex-col gap-1">
        <Heading as="h2" variant="h3">Situação de aceites por perfil</Heading>
        <Text tone="secondary" variant="body-small">
          {pendingCount} de {rows.length} usuários com aceite pendente.
        </Text>
      </div>
      {rows.length === 0 ? (
        <div className="rounded border border-dashed p-6 text-center text-sm text-[var(--color-text-secondary)]">
          Nenhum usuário ativo com aceite obrigatório.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border bg-[var(--surface-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] uppercase">
              <tr>
                <th className="p-3">Usuário</th>
                <th className="p-3">Organização</th>
                <th className="p-3">Papel</th>
                <th className="p-3">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-strong)]">
              {rows.map((row) => (
                <tr key={row.userId} className="hover:bg-[var(--surface-subtle)]">
                  <td className="p-3">
                    {row.fullName}
                    <div className="text-xs text-[var(--color-text-secondary)]">{row.email}</div>
                  </td>
                  <td className="p-3">{row.organizationName}</td>
                  <td className="p-3">{row.role}</td>
                  <td className="p-3">
                    {row.pendingTypes.length === 0
                      ? 'Em dia'
                      : `Pendente: ${row.pendingTypes.map((type) => TYPE_LABEL[type] ?? type).join(', ')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
