import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { EmptyState } from '@/design-system/feedback/empty-state';

export type IntegratorItem = {
  readonly id: string;
  readonly name: string;
  readonly paymentFlow?: 'DIRETO' | 'VIA_INTEGRADOR' | null;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
  }[];
};

/** Tabela de integradores ativos da carteira do gestor regional. */
export function IntegratorsTable({
  integrators,
}: {
  readonly integrators: readonly IntegratorItem[];
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-6">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <Heading as="h2" variant="h3">
          Integradores Ativos ({integrators.length})
        </Heading>
        <Link
          href="/painel/integradores"
          className="text-xs font-semibold text-[var(--accent-brand-text)] hover:underline"
        >
          + Cadastrar Novo Integrador
        </Link>
      </div>

      {integrators.length === 0 ? (
        <EmptyState
          title="Nenhum integrador credenciado"
          description="Sua carteira regional ainda não possui empresas parceiras cadastradas. Inicie o credenciamento para expandir a operação."
          action={{
            label: "Cadastrar 1º Integrador",
            href: "/painel/integradores",
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded border border-[var(--border-default)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text-muted)]">
              <tr>
                <th className="p-3">Empresa Integrador</th>
                <th className="p-3">Titular / Contato</th>
                <th className="p-3">Cobrança Cliente</th>
                <th className="p-3">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {integrators.map((integ) => (
                <tr key={integ.id} className="hover:bg-[var(--surface-subtle)]">
                  <td className="p-3 font-semibold text-[var(--color-text-primary)]">{integ.name}</td>
                  <td className="p-3 text-[var(--color-text-secondary)]">
                    {integ.users[0]?.fullName ?? 'Sem titular'} ({integ.users[0]?.email ?? '-'})
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        integ.paymentFlow === 'DIRETO'
                          ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
                          : 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)]'
                      }`}
                    >
                      {integ.paymentFlow === 'DIRETO' ? 'Via Asaas (R$ 2,00)' : 'Cobrança Própria'}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-xs font-bold text-[var(--status-active-text)]">
                      Ativo
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
