'use client';

import { useState } from 'react';
import { ConfirmActivationModal } from './confirm-activation-modal';
import { SendActivationBoletoModal } from './send-activation-boleto-modal';
import { EquipmentStatusDrawer } from './equipment-status-drawer';
import { ConsumerChargesTable } from './consumer-charges-table';
import type { GestorHierarchyNode } from '@/modules/billing/domain/faturamento-types';
import { Heading } from '@/design-system/typography/heading';

export function HierarchicalChargesTable({ hierarchy }: { readonly hierarchy: readonly GestorHierarchyNode[] }) {
  const [activeChargeId, setActiveChargeId] = useState<string | null>(null);
  const [boletoChargeId, setBoletoChargeId] = useState<string | null>(null);
  const [activeConsumerId, setActiveConsumerId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
        <Heading as="h3" variant="section" className="mb-4">
          Ativações e Mensalidades por Gestão
        </Heading>
        <div className="flex flex-col gap-6">
          {hierarchy.map((gestor) => (
            <div key={gestor.gestorId} className="rounded border border-[var(--border-default)] p-3">
              <div className="text-sm font-bold text-[var(--text-primary)]">
                Gestor: {gestor.gestorName}
              </div>
              <div className="mt-2 flex flex-col gap-4 pl-4">
                {gestor.integrators.map((integrator) => (
                  <div
                    key={integrator.integratorId}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3"
                  >
                    <div className="text-xs font-semibold text-[var(--text-secondary)]">
                      Integrador: {integrator.integratorName}
                    </div>
                    <div className="mt-2 flex flex-col gap-3 pl-3">
                      {integrator.consumers.map((consumer) => (
                        <ConsumerChargesTable
                          key={consumer.consumerAccountId}
                          consumer={consumer}
                          onOpenEquipments={setActiveConsumerId}
                          onSendBoleto={setBoletoChargeId}
                          onConfirmActivation={setActiveChargeId}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeChargeId && (
        <ConfirmActivationModal
          key={activeChargeId}
          chargeId={activeChargeId}
          onClose={() => setActiveChargeId(null)}
        />
      )}
      {boletoChargeId && (
        <SendActivationBoletoModal
          key={boletoChargeId}
          chargeId={boletoChargeId}
          onClose={() => setBoletoChargeId(null)}
        />
      )}
      <EquipmentStatusDrawer consumerAccountId={activeConsumerId} onClose={() => setActiveConsumerId(null)} />
    </div>
  );
}
