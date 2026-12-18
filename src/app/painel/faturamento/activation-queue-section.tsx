'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { ConfirmActivationModal } from './confirm-activation-modal';
import { SendActivationBoletoModal } from './send-activation-boleto-modal';
import type { GestorHierarchyNode } from '@/modules/billing/domain/faturamento-types';

type ActivationRow = {
  readonly id: string;
  readonly integratorName: string;
  readonly consumerName: string;
  readonly period: string;
  readonly amount: number;
  readonly canSendBoleto: boolean;
  readonly canConfirmPayment: boolean;
  readonly activationStep: string | null;
};

function collectPendingActivations(hierarchy: readonly GestorHierarchyNode[]): ActivationRow[] {
  const rows: ActivationRow[] = [];
  for (const gestor of hierarchy) {
    for (const integrator of gestor.integrators) {
      for (const consumer of integrator.consumers) {
        for (const charge of consumer.charges) {
          if (!charge.canSendBoleto && !charge.canConfirmPayment) continue;
          rows.push({
            id: charge.id,
            integratorName: integrator.integratorName,
            consumerName: consumer.consumerName,
            period: charge.period,
            amount: charge.totalAmount,
            canSendBoleto: charge.canSendBoleto,
            canConfirmPayment: charge.canConfirmPayment,
            activationStep: charge.activationStep,
          });
        }
      }
    }
  }
  return rows;
}

/** Fila contínua de 1ªs licenças (sob demanda), separada do fechamento diário. */
export function ActivationQueueSection({ hierarchy }: { readonly hierarchy: readonly GestorHierarchyNode[] }) {
  const [boletoChargeId, setBoletoChargeId] = useState<string | null>(null);
  const [confirmChargeId, setConfirmChargeId] = useState<string | null>(null);
  const rows = collectPendingActivations(hierarchy);

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">Fila de Ativações — 1ªs Licenças (Sob Demanda)</Heading>
      <Text tone="secondary" className="mb-3 text-xs">
        Boletos avulsos gerados a qualquer momento na ativação inicial. Não fazem parte do boleto do fechamento diário.
      </Text>

      {rows.length === 0 ? (
        <Text tone="muted">Nenhuma 1ª licença aguardando envio de boleto ou confirmação de pagamento.</Text>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Integrador</th>
                <th className="py-2 pr-3">Consumidor</th>
                <th className="py-2 pr-3">Período</th>
                <th className="py-2 pr-3">Valor</th>
                <th className="py-2 pr-3">Etapa</th>
                <th className="py-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 pr-3 font-medium">{row.integratorName}</td>
                  <td className="py-2 pr-3">{row.consumerName}</td>
                  <td className="py-2 pr-3 font-mono">{row.period}</td>
                  <td className="py-2 pr-3 font-semibold">{formatMoney(row.amount)}</td>
                  <td className="py-2 pr-3">{row.activationStep ?? 'PENDENTE'}</td>
                  <td className="py-2 text-right">
                    {row.canSendBoleto && (
                      <Button size="sm" variant="outline" onClick={() => setBoletoChargeId(row.id)}>
                        Enviar Boleto (1ª Licença)
                      </Button>
                    )}
                    {row.canConfirmPayment && (
                      <Button size="sm" variant="solid" onClick={() => setConfirmChargeId(row.id)}>
                        Confirmar Pagamento & Ativar
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {boletoChargeId && <SendActivationBoletoModal key={boletoChargeId} chargeId={boletoChargeId} onClose={() => setBoletoChargeId(null)} />}
      {confirmChargeId && <ConfirmActivationModal key={confirmChargeId} chargeId={confirmChargeId} onClose={() => setConfirmChargeId(null)} />}
    </section>
  );
}
