import { ResolveDisputeForm } from '@/app/painel/components/resolve-dispute-form';
import { BatchResolveForm } from '@/app/painel/contestacoes/components/batch-resolve-form';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import {
  DISPUTE_REASON_LABELS,
  type DisputeReasonCode,
} from '@/modules/billing/domain/closing-dispute-reason-rules';
import type { OpenDisputeRow } from '@/modules/billing/server/closing-dispute-read-service';

const DEFAULT_SLA_BADGE = {
  label: 'Dentro do prazo',
  cls: 'bg-[var(--surface-inset)] text-[var(--color-text-secondary)]',
};

const SLA_BADGE: Readonly<Record<string, { readonly label: string; readonly cls: string }>> = {
  ATRASADA: {
    label: 'SLA estourado (escalonada ao SUPORTE)',
    cls: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  },
  ATENCAO: {
    label: 'SLA < 48h para o corte/vencimento',
    cls: 'bg-[var(--status-warning-surface)] text-[var(--status-warning-text)]',
  },
  NO_PRAZO: DEFAULT_SLA_BADGE,
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function DisputeIntegratorGroup({
  integratorName,
  disputes,
  isSuporte,
}: {
  readonly integratorName: string;
  readonly disputes: readonly OpenDisputeRow[];
  readonly isSuporte: boolean;
}) {
  const heldTotal = disputes.reduce((sum, entry) => sum + entry.lineAmount, 0);
  const slaStatus = disputes[0]?.slaStatus ?? 'NO_PRAZO';
  const sla = SLA_BADGE[slaStatus] ?? DEFAULT_SLA_BADGE;

  return (
    <section className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold">{integratorName}</span>{' '}
          <span className="text-xs text-[var(--text-secondary)]">
            · {disputes.length} contestação(ões) · retido: <strong>{formatMoney(heldTotal)}</strong>
          </span>
        </div>
        <span className={`rounded px-2 py-0.5 text-xs font-medium ${sla.cls}`}>{sla.label}</span>
      </div>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Efeito: <strong>Confirmar</strong> mantém a linha na cobrança (principal ou complementar);{' '}
        <strong>Cancelar</strong> remove do boleto e reduz a base de repasse de Gestor/Fornecedor/SUPORTE.
      </p>

      <div className="mt-3 flex flex-col gap-3">
        {disputes.map((dispute) => {
          const isIntervention = isSuporte && dispute.managerId !== null;
          const codeLabel =
            DISPUTE_REASON_LABELS[dispute.reasonCode as DisputeReasonCode] ?? dispute.reasonCode;
          return (
            <article key={dispute.id} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <span>
                  Fechamento {dispute.period} ({STATUS_LABEL[dispute.reportStatus] ?? dispute.reportStatus}) ·{' '}
                  {dispute.lineDescription} — {formatMoney(dispute.lineAmount)}
                </span>
                <span className="text-[var(--text-muted)]">
                  {dispute.managerId === null
                    ? `Custódia · ${dispute.daysOpen}d`
                    : `Gestor: ${dispute.managerName ?? 'Gestor'} · ${dispute.daysOpen}d`}
                </span>
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Tipo: <strong>{codeLabel}</strong> · Detalhe: {dispute.reason}
              </p>
              <ResolveDisputeForm disputeId={dispute.id} requireNote={isIntervention} />
            </article>
          );
        })}
      </div>

      {disputes.length >= 2 && <BatchResolveForm disputeIds={disputes.map((entry) => entry.id)} />}
    </section>
  );
}
