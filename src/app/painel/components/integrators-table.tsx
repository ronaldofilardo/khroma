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
          className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
        >
          + Cadastrar Novo Integrador →
        </Link>
      </div>

      {integrators.length === 0 ? (
        <EmptyState
          icon="🏢"
          title="Nenhum integrador credenciado"
          description="Sua carteira regional ainda não possui empresas parceiras cadastradas. Inicie o credenciamento para expandir a operação."
          action={{
            label: "Cadastrar 1º Integrador",
            href: "/painel/integradores",
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded border">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-[var(--color-surface-subtle)] text-xs font-semibold text-gray-700 uppercase">
              <tr>
                <th className="p-3">Empresa Integrador</th>
                <th className="p-3">Titular / Contato</th>
                <th className="p-3">Cobrança Cliente</th>
                <th className="p-3">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {integrators.map((integ) => (
                <tr key={integ.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-gray-900">{integ.name}</td>
                  <td className="p-3 text-gray-600">
                    {integ.users[0]?.fullName ?? 'Sem titular'} ({integ.users[0]?.email ?? '-'})
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        integ.paymentFlow === 'DIRETO'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {integ.paymentFlow === 'DIRETO' ? 'Via Asaas (R$ 2,00)' : 'Cobrança Própria'}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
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
