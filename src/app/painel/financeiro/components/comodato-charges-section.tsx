'use client';

import type { ComodatoChargeDto } from '@/app/painel/financeiro/comodato-serialization';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatMoney } from '@/lib/format';
import { ReportComodatoPaymentButton } from './report-comodato-payment-button';

const STEP_LABEL: Readonly<Record<string, string>> = {
  SOLICITACAO: 'Aguardando envio do boleto',
  BOLETO_ENVIADO: 'Boleto disponível — pague e informe',
  PAGO_INFORMADO: 'Pagamento informado — aguardando SUPORTE',
  PAGA: 'Paga',
};

export function ComodatoChargesSection({
  comodatoCharges,
}: {
  readonly comodatoCharges: readonly ComodatoChargeDto[];
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div>
        <Heading as="h2" variant="h3">
          Boletos de Comodato de Equipamentos (Asaas → Khroma)
        </Heading>
        <Text tone="secondary" className="text-xs mt-0.5">
          Equipamentos despachados em comodato, parcelados conforme o prazo do produto no catálogo.
        </Text>
      </div>

      {comodatoCharges.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
          Nenhum boleto de comodato emitido para sua organização até o momento.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {comodatoCharges.map((entry) => (
            <details
              key={entry.id}
              className="rounded border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs"
            >
              <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none">
                <span className="font-semibold text-[var(--text-primary)]">
                  {entry.productCode} — {entry.productName} ({entry.quantity} un.)
                  {entry.linkedSerials.length > 0 && (
                    <span className="ml-2 font-mono text-[10px] text-[var(--status-info-text)]">
                      S/N: {entry.linkedSerials.map((sn) => sn.serialNumber).join(', ')}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    {formatMoney(entry.totalAmount)} ({entry.paidInstallmentsCount}/{entry.installmentsCount} pagas)
                  </span>
                  <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
                    {entry.status}
                  </span>
                </span>
              </summary>
              <div className="mt-2 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-2">
                {entry.installments.map((inst) => (
                  <div key={inst.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                    <span className="font-mono text-[var(--text-secondary)]">
                      Parcela {inst.installmentNumber}/{inst.totalInstallments} · Venc.{' '}
                      {new Date(inst.dueDate).toLocaleDateString('pt-BR')}
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      {inst.boletoReference && (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          Ref: {inst.boletoReference}
                        </span>
                      )}
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {formatMoney(inst.amount)}
                      </span>
                      <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                        {inst.step ? (STEP_LABEL[inst.step] ?? inst.status) : inst.status}
                      </span>
                      {inst.isUnifiedWithActivation && (
                        <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
                          Unificada na 1ª licença
                        </span>
                      )}
                      {inst.canReportPayment && <ReportComodatoPaymentButton installmentId={inst.id} />}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
