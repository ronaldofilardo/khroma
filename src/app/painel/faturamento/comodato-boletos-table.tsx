'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { SendComodatoBoletoModal, type SendComodatoTarget } from './send-comodato-boleto-modal';
import { ConfirmComodatoPaymentModal } from './confirm-comodato-payment-modal';
import { ComodatoBoletosRow } from './comodato-boletos-row';

export function ComodatoBoletosTable({
  rows,
}: {
  readonly rows: readonly ScopedComodatoRowDto[];
}) {
  const [sendTarget, setSendTarget] = useState<SendComodatoTarget | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div>
        <Heading as="h2" variant="h3">Boletos & Parcelas de Comodato (Equipamentos)</Heading>
        <Text tone="secondary" className="mt-0.5 text-xs">
          Controle de parcelas (1..N) e confirmação de pagamento de comodato.
        </Text>
      </div>

      {rows.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
          Nenhum boleto de comodato registrado no escopo atual.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2">Pedido</th>
                <th className="py-2">Integrador</th>
                <th className="py-2">Equipamento & S/N(s)</th>
                <th className="py-2">Parcelas</th>
                <th className="py-2">Parcela Atual</th>
                <th className="py-2">Etapa</th>
                <th className="py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((row) => (
                <ComodatoBoletosRow
                  key={row.id}
                  row={row}
                  onSendBoleto={() => {
                    if (!row.activeInstallment) return;
                    setSendTarget({
                      installmentId: row.activeInstallment.id,
                      installmentNumber: row.activeInstallment.installmentNumber,
                      totalInstallments: row.activeInstallment.totalInstallments,
                      productLabel: `${row.productCode} — ${row.productName}`,
                      quantity: row.quantity,
                    });
                  }}
                  onConfirmPayment={setConfirmTarget}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sendTarget && (
        <SendComodatoBoletoModal
          key={sendTarget.installmentId}
          target={sendTarget}
          onClose={() => setSendTarget(null)}
        />
      )}
      {confirmTarget && (
        <ConfirmComodatoPaymentModal
          key={confirmTarget}
          installmentId={confirmTarget}
          onClose={() => setConfirmTarget(null)}
        />
      )}
    </section>
  );
}
