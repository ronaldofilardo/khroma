import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatDate, formatMoney, toNumber } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';

type ChargeLike = {
  readonly id: string;
  readonly organizationId: string;
  readonly consumerAccount: { readonly name: string };
  readonly period: string;
  readonly channel: string;
  readonly totalAmount: { toString(): string };
  readonly status: string;
  readonly dueDate: Date;
};

/** Cobranças dos consumidores finais de todos os integradores. */
export function ChargesTable({
  charges,
  orgNames,
}: {
  readonly charges: readonly ChargeLike[];
  readonly orgNames: Readonly<Record<string, string>>;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        Cobranças aos Consumidores
      </Heading>
      {charges.length === 0 ? (
        <Text tone="muted">Nenhuma cobrança gerada.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
                  <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-[var(--text-muted)]">
              <th className="py-2 pr-3">Integrador</th>
              <th className="py-2 pr-3">Conta</th>
              <th className="py-2 pr-3">Período</th>
              <th className="py-2 pr-3">Canal</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Vencimento</th>
            </tr>
          </thead>
          <tbody>
            {charges.map((charge) => (
              <tr key={charge.id} className="border-b border-[var(--color-border-subtle)]">
                <td className="py-2 pr-3">{orgNames[charge.organizationId] ?? '—'}</td>
                <td className="py-2 pr-3">{charge.consumerAccount.name}</td>
                <td className="py-2 pr-3">{charge.period}</td>
                <td className="py-2 pr-3">{charge.channel === 'ASAAS' ? 'Asaas' : charge.channel === 'INTEGRADOR_ASAAS' ? 'Asaas (integrador)' : 'Próprio'}</td>
                <td className="py-2 pr-3 font-semibold">
                  {formatMoney(toNumber(charge.totalAmount))}
                </td>
                <td className="py-2 pr-3">{STATUS_LABEL[charge.status] ?? charge.status}</td>
                <td className="py-2 pr-3">{formatDate(charge.dueDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
</div>
      )}
    </div>
  );
}
