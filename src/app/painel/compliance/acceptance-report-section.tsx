import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { AcceptanceReportRow } from '@/modules/compliance/domain/acceptance-rules';

const TYPE_LABEL: Record<string, string> = {
  TERMOS_DE_USO: 'Termos de uso',
  POLITICA_PRIVACIDADE: 'Política de privacidade',
};

/** Relatório de aceites para o SUPORTE. Separado do relatório de fechamento. */
export function AcceptanceReportSection({ rows }: { readonly rows: readonly AcceptanceReportRow[] }) {
  const pendingCount = rows.filter((row) => row.pendingTypes.length > 0).length;
  return (
    <section className="flex flex-col gap-3">
      <Heading as="h2" variant="h3">Aceites de gestores e integradores</Heading>
      <Text tone="secondary">
        {pendingCount} de {rows.length} usuários com aceite pendente.
      </Text>
      {rows.length === 0 ? (
        <Text tone="secondary">Nenhum gestor ou integrador ativo.</Text>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="py-2 pr-4 font-medium">Usuário</th>
                <th className="py-2 pr-4 font-medium">Organização</th>
                <th className="py-2 pr-4 font-medium">Papel</th>
                <th className="py-2 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.userId} className="border-t border-[var(--color-border-subtle)]">
                  <td className="py-2 pr-4">
                    {row.fullName}
                    <div className="text-xs text-[var(--color-text-secondary)]">{row.email}</div>
                  </td>
                  <td className="py-2 pr-4">{row.organizationName}</td>
                  <td className="py-2 pr-4">{row.role}</td>
                  <td className="py-2">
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
