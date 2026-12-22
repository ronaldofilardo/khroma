'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Badge } from '@/design-system/primitives/badge';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { groupComodatoRowsByIntegratorAndClient } from '@/modules/billing/domain/comodato-grouping-rules';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { SendComodatoBoletoModal, type SendComodatoTarget } from './send-comodato-boleto-modal';
import { ConfirmComodatoPaymentModal } from './confirm-comodato-payment-modal';
import { ComodatoClientGroupCard } from './comodato-client-group-card';

export function ComodatoBoletosTable({
  rows,
  onMutated,
}: {
  readonly rows: readonly ScopedComodatoRowDto[];
  readonly onMutated?: () => void;
}) {
  const [sendTarget, setSendTarget] = useState<SendComodatoTarget | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);
  const integratorGroups = groupComodatoRowsByIntegratorAndClient(rows);

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div>
        <Heading as="h2" variant="h3">Boletos & Parcelas de Comodato (Equipamentos)</Heading>
        <Text tone="secondary" className="mt-0.5 text-xs">
          Agrupado por Integrador › Cliente (identificador opaco, sem dados pessoais). Envie por cliente ou individualmente.
        </Text>
      </div>

      {integratorGroups.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
          Nenhum boleto de comodato registrado no escopo atual.
        </div>
      ) : (
        <div className="space-y-4">
          {integratorGroups.map((integrator) => (
            <div key={integrator.integratorOrgId} className="space-y-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">{integrator.integratorName}</span>
                  <Badge tone="neutral" size="xs">{integrator.clients.length} cliente(s)</Badge>
                  <Badge tone="neutral" size="xs">{integrator.totalRows} equip.</Badge>
                </div>
                {integrator.awaitingBoletoCount > 0 && (
                  <Badge tone="warning" size="xs">
                    {integrator.awaitingBoletoCount} aguardando boleto · {formatMoney(integrator.awaitingBoletoAmount)}
                  </Badge>
                )}
              </div>
              <div className="space-y-2">
                {integrator.clients.map((client) => (
                  <ComodatoClientGroupCard
                    key={`${integrator.integratorOrgId}:${client.consumerGroupKey}`}
                    integratorName={integrator.integratorName}
                    group={client}
                    onSendTarget={setSendTarget}
                    onConfirmPayment={setConfirmTarget}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {sendTarget && (
        <SendComodatoBoletoModal
          key={sendTarget.installmentIds.join(',')}
          target={sendTarget}
          onClose={() => setSendTarget(null)}
          onSuccess={onMutated}
        />
      )}
      {confirmTarget && (
        <ConfirmComodatoPaymentModal
          key={confirmTarget}
          installmentId={confirmTarget}
          onClose={() => setConfirmTarget(null)}
          onSuccess={onMutated}
        />
      )}
    </section>
  );
}
