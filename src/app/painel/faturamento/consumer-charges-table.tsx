'use client';

import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { ConsumerHierarchyNode } from '@/modules/billing/domain/faturamento-types';

type Props = {
  readonly consumer: ConsumerHierarchyNode;
  readonly onOpenEquipments: (consumerAccountId: string) => void;
  readonly onSendBoleto: (chargeId: string) => void;
  readonly onConfirmActivation: (chargeId: string) => void;
};

/** Cartão do consumidor com as cobranças e as ações do fluxo de ativação. */
export function ConsumerChargesTable({
  consumer,
  onOpenEquipments,
  onSendBoleto,
  onConfirmActivation,
}: Props) {
  return (
    <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--text-primary)]">{consumer.consumerName}</span>
        <Button variant="ghost" onClick={() => onOpenEquipments(consumer.consumerAccountId)}>
          Equipamentos
        </Button>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <th className="py-1">Período</th>
              <th className="py-1">Tipo</th>
              <th className="py-1">Divisão</th>
              <th className="py-1">Valor</th>
              <th className="py-1">Vencimento</th>
              <th className="py-1">Status</th>
              <th className="py-1">Canal</th>
              <th className="py-1 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {consumer.charges.map((charge) => (
              <tr key={charge.id}>
                <td className="py-2 font-mono">{charge.period}</td>
                <td className="py-2 font-semibold text-[var(--status-info-text)]">{charge.type}</td>
                <td className="py-2">
                  {charge.hasComodato
                    ? 'Licença + Comodato'
                    : charge.split === 'EQUIPAMENTO'
                      ? 'Equipamentos'
                      : charge.split === 'SERVICO'
                        ? 'Serviços'
                        : 'Único'}
                </td>
                <td className="py-2">{formatMoney(charge.totalAmount)}</td>
                <td className="py-2">{new Date(charge.dueDate).toLocaleDateString('pt-BR')}</td>
                <td className="py-2">
                  <span className="rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                    {charge.status}
                  </span>
                  {charge.activationStep === 'PAGO_INFORMADO' && (
                    <span className="ml-1 rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
                      Pagamento informado
                    </span>
                  )}
                </td>
                <td className="py-2">{charge.channel}</td>
                <td className="py-2 text-right">
                  {charge.canSendBoleto && (
                    <Button variant="outline" onClick={() => onSendBoleto(charge.id)}>
                      Enviar Boleto
                    </Button>
                  )}
                  {charge.canConfirmPayment && (
                    <Button variant="solid" onClick={() => onConfirmActivation(charge.id)}>
                      Ativar Licença ★
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
