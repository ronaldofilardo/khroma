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
    <div className="rounded-[var(--radius-lg)] border-2 border-amber-300 bg-amber-50 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <Heading as="h2" variant="h3" className="text-amber-900">
              Atenção: {unassigned.length} Integrador(es) sob Custódia Direta do SUPORTE
            </Heading>
          </div>
          <Text variant="body-small" className="mt-1 text-amber-800">
            Estas empresas integradoras não possuem um Gestor titular ativo responsável. Atribua-as
            a um Gestor para garantir o acompanhamento da carteira.
          </Text>
        </div>
        <Link
          href="/painel/custodia"
          className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-amber-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-900"
        >
          Transferir Carteira →
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto rounded border border-amber-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-amber-100 text-xs font-semibold text-amber-900 uppercase">
            <tr>
              <th className="p-3">Empresa Integrador</th>
              <th className="p-3">Titular / Contato</th>
              <th className="p-3">Cobrança Cliente</th>
              <th className="p-3">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {unassigned.map((integ) => (
              <tr key={integ.id}>
                <td className="p-3 font-medium text-gray-900">{integ.name}</td>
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
                    {integ.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
                  </span>
                </td>
                <td className="p-3">
                  <Link
                    href="/painel/custodia"
                    className="text-xs font-semibold text-amber-800 underline hover:text-amber-900"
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
