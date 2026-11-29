import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatMoney, toNumber } from '@/app/painel/faturamento/amount-format';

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
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        Ledger da Taxa Operacional
      </Heading>
      <div className="flex flex-wrap gap-6 text-sm">
        <div>
          <div className="text-xs text-[var(--text-muted)]">Apurada (boletos Asaas pagos)</div>
          <div className="font-semibold text-[var(--status-active-text)]">{formatMoney(apurada)}</div>
        </div>
        <div>
          <div className="text-xs text-[var(--text-muted)]">Estornos</div>
          <div className="font-semibold text-[var(--status-pending-text)]">{formatMoney(estorno)}</div>
        </div>
        <div>
          <div className="text-xs text-[var(--text-muted)]">Líquido a receber</div>
          <div className="font-semibold text-[var(--text-primary)]">{formatMoney(apurada + estorno)}</div>
        </div>
      </div>
      <Text tone="muted" className="mt-2 text-xs">
        Ledger append-only: cada entrada é criada uma única vez por cobrança (webhook duplicado
        não duplica taxa) e nunca é excluída.
      </Text>
    </div>
  );
}
