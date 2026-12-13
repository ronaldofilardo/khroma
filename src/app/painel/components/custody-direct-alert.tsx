import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

export type UnassignedIntegrator = {
  readonly id: string;
  readonly name: string;
  readonly paymentFlow?: 'DIRETO' | 'VIA_INTEGRADOR' | null;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
  }[];
};

export function CustodyDirectAlert({
  unassigned,
}: {
  readonly unassigned: readonly UnassignedIntegrator[];
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border-2 border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <Heading as="h2" variant="h3" className="text-[var(--status-pending-text)]">
              Atenção: {unassigned.length} Integrador(es) sob Custódia Direta do SUPORTE
            </Heading>
          </div>
          <Text variant="body-small" className="mt-1 text-[var(--status-pending-text)]">
            Estas empresas integradoras não possuem um Gestor titular ativo responsável. Atribua-as
            a um Gestor para garantir o acompanhamento da carteira.
          </Text>
        </div>
        <Link
          href="/painel/custodia"
          className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--status-pending-text)] px-4 py-2 text-sm font-semibold text-[var(--text-inverse)] transition-colors hover:bg-[var(--status-pending-text)]"
        >
          Transferir Carteira →
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto rounded border border-[var(--status-pending-border)] bg-[var(--surface-card)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-[var(--status-pending-surface)] text-xs font-semibold text-[var(--status-pending-text)] uppercase">
            <tr>
              <th className="p-3">Empresa Integrador</th>
              <th className="p-3">Titular / Contato</th>
              <th className="p-3">Cobrança Cliente</th>
              <th className="p-3">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--status-pending-text)]">
            {unassigned.map((integ) => (
              <tr key={integ.id}>
                <td className="p-3 font-medium text-[var(--color-text-primary)]">{integ.name}</td>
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
                    {integ.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
                  </span>
                </td>
                <td className="p-3">
                  <Link
                    href="/painel/custodia"
                    className="text-xs font-semibold text-[var(--status-pending-text)] underline hover:text-[var(--status-pending-text)]"
                  >
                    Alocar Gestor
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
