import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function toNumber(value: { toString(): string }): number {
  return Number(String(value));
}

const STATUS_LABEL: Readonly<Record<string, string>> = {
  GERADO: 'Gerado',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  QUITADO: 'Quitado',
  VENCIDO: 'Vencido',
  CANCELADO: 'Cancelado',
  EMITIDA: 'Emitida',
  PAGA: 'Paga',
  CANCELADA: 'Cancelada',
  ESTORNADA: 'Estornada',
};

type FeeEntryLike = {
  readonly id: string;
  readonly kind: string;
  readonly amount: { toString(): string };
  readonly reason: string;
  readonly createdAt: Date;
};

/** Ledger da taxa operacional: apurada, estornos e líquido. */
export function FeeLedgerCard({ entries }: { readonly entries: readonly FeeEntryLike[] }) {
  const apurada = entries
    .filter((entry) => entry.kind === 'APURADA')
    .reduce((sum, entry) => sum + toNumber(entry.amount), 0);
  const estorno = entries
    .filter((entry) => entry.kind === 'ESTORNO')
    .reduce((sum, entry) => sum + toNumber(entry.amount), 0);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        Ledger da Taxa Operacional
      </Heading>
      <div className="flex flex-wrap gap-6 text-sm">
        <div>
          <div className="text-xs text-gray-600">Apurada (boletos Asaas pagos)</div>
          <div className="font-semibold text-emerald-700">{formatMoney(apurada)}</div>
        </div>
        <div>
          <div className="text-xs text-gray-600">Estornos</div>
          <div className="font-semibold text-amber-700">{formatMoney(estorno)}</div>
        </div>
        <div>
          <div className="text-xs text-gray-600">Líquido a receber</div>
          <div className="font-semibold">{formatMoney(apurada + estorno)}</div>
        </div>
      </div>
      <Text tone="muted" className="mt-2 text-xs">
        Ledger append-only: cada entrada é criada uma única vez por cobrança (webhook duplicado
        não duplica taxa) e nunca é excluída.
      </Text>
    </div>
  );
}

type ReportLike = {
  readonly id: string;
  readonly organizationId: string;
  readonly period: string;
  readonly dueDate: Date | null;
  readonly totalAmount: { toString(): string };
  readonly status: string;
  readonly lines: readonly unknown[];
};

/** Fechamentos de todos os integradores (visão do SUPORTE). */
export function ReportsTable({
  reports,
  orgNames,
}: {
  readonly reports: readonly ReportLike[];
  readonly orgNames: Readonly<Record<string, string>>;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        Fechamentos dos Integradores
      </Heading>
      {reports.length === 0 ? (
        <Text tone="muted">Nenhum fechamento gerado.</Text>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-gray-500">
              <th className="py-2 pr-3">Integrador</th>
              <th className="py-2 pr-3">Período</th>
              <th className="py-2 pr-3">Linhas</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Limite</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id} className="border-b border-[var(--color-border-subtle)]">
                <td className="py-2 pr-3">{orgNames[report.organizationId] ?? '—'}</td>
                <td className="py-2 pr-3">{report.period}</td>
                <td className="py-2 pr-3">{report.lines.length}</td>
                <td className="py-2 pr-3 font-semibold">
                  {formatMoney(toNumber(report.totalAmount))}
                </td>
                <td className="py-2 pr-3">{STATUS_LABEL[report.status] ?? report.status}</td>
                <td className="py-2 pr-3">
                  {report.dueDate === null ? '—' : formatDate(report.dueDate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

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
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-gray-500">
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
                <td className="py-2 pr-3">{charge.channel === 'ASAAS' ? 'Asaas' : 'Próprio'}</td>
                <td className="py-2 pr-3 font-semibold">
                  {formatMoney(toNumber(charge.totalAmount))}
                </td>
                <td className="py-2 pr-3">{STATUS_LABEL[charge.status] ?? charge.status}</td>
                <td className="py-2 pr-3">{formatDate(charge.dueDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
