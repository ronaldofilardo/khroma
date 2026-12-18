import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ResolveDisputeForm } from '@/app/painel/components/resolve-dispute-form';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { OpenDisputeRow } from '@/modules/billing/server/closing-dispute-read-service';

function DisputeCardsList({
  disputes,
  requireNote,
  emptyText,
}: {
  readonly disputes: readonly OpenDisputeRow[];
  readonly requireNote: boolean;
  readonly emptyText: string;
}) {
  if (disputes.length === 0) return <Text tone="muted">{emptyText}</Text>;
  return (
    <div className="flex flex-col gap-3">
      {disputes.map((dispute) => (
        <article key={dispute.id} className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span>{dispute.integratorName} · fechamento {dispute.period}</span>
            <span className="text-[var(--text-muted)]">
              {dispute.managerId ? `Gestor: ${dispute.managerName ?? 'Gestor'} · ${dispute.daysOpen}d` : `Custódia · ${dispute.daysOpen}d`}
            </span>
          </div>
          <div className="mt-1">{dispute.lineDescription} — <strong>{formatMoney(dispute.lineAmount)}</strong></div>
          <p className="mt-1 whitespace-pre-wrap text-[var(--text-secondary)]">Motivo: {dispute.reason}</p>
          <ResolveDisputeForm disputeId={dispute.id} requireNote={requireNote} />
        </article>
      ))}
    </div>
  );
}

export function ClosingDisputesTab({ disputes }: { readonly disputes: readonly OpenDisputeRow[] }) {
  const custodyDisputes = disputes.filter((dispute) => dispute.managerId === null);
  const managerDisputes = disputes.filter((dispute) => dispute.managerId !== null);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <Heading as="h3" variant="h3" className="mb-1">Sob Custódia (SUPORTE resolve)</Heading>
        <Text tone="secondary" className="mb-3 text-xs">Integradores sem gestor vinculado.</Text>
        <DisputeCardsList disputes={custodyDisputes} requireNote={false} emptyText="Nenhuma contestação em custódia." />
      </section>
      <section>
        <Heading as="h3" variant="h3" className="mb-1">Com Gestor (Intervenção por atraso)</Heading>
        <Text tone="secondary" className="mb-3 text-xs">
          Intervenção do SUPORTE exige justificativa e registra auditoria em nome do gestor.
        </Text>
        <DisputeCardsList disputes={managerDisputes} requireNote={true} emptyText="Nenhuma contestação aberta com gestores." />
      </section>
    </div>
  );
}
