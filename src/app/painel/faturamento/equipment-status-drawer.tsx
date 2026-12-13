'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import { getConsumerEquipmentsAction } from './actions';

type ConsumerEquipmentPayload = Awaited<ReturnType<typeof getConsumerEquipmentsAction>>;

type Props = {
  readonly consumerAccountId: string | null;
  readonly onClose: () => void;
};

export function EquipmentStatusDrawer({ consumerAccountId, onClose }: Props) {
  const [payload, setPayload] = useState<ConsumerEquipmentPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useModalA11y({ isOpen: Boolean(consumerAccountId), containerRef: panelRef, onEscape: onClose });

  useEffect(() => {
    if (!consumerAccountId) return;
    setLoading(true);
    getConsumerEquipmentsAction(consumerAccountId)
      .then((response) => setPayload(response))
      .catch(() => setPayload(null))
      .finally(() => setLoading(false));
  }, [consumerAccountId]);

  if (!consumerAccountId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex justify-end bg-black/60"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="flex h-dvh w-full max-w-lg flex-col border-l border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h3 id={titleId} className="text-base font-semibold text-[var(--text-primary)]">Equipamentos & Serviços</h3>
            <p className="text-xs text-[var(--text-muted)]">{payload?.consumerName ?? 'Carregando...'}</p>
          </div>
          <Button variant="ghost" aria-label="Fechar painel" onClick={onClose}>Fechar</Button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {loading && <div className="text-sm text-[var(--text-muted)]">Buscando itens...</div>}
          {!loading && payload && (
            <div className="flex flex-col gap-4">
              <div>
                <h4 className="text-xs font-semibold uppercase text-[var(--text-muted)]">Serviços Contratados</h4>
                <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] text-xs">
                  {payload.services.map((service) => (
                    <div key={service.id} className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[var(--text-primary)]">{service.productName}</span>
                        <span className="rounded bg-[var(--surface-inset)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                          {service.activationStatus}
                        </span>
                      </div>
                      <div className="mt-1 text-[var(--text-muted)]">Serial: {service.serialNumber ?? '—'}</div>
                      {service.confirmedBy && (
                        <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          Confirmado por: <span className="font-semibold">{service.confirmedBy}</span>
                          {service.confirmationReason ? ` — "${service.confirmationReason}"` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {payload.blocks.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase text-[var(--text-muted)]">Histórico de Bloqueios</h4>
                  <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] text-xs">
                    {payload.blocks.map((block) => (
                      <div key={block.id} className="p-2">
                        <div className="font-medium text-[var(--status-danger-text)]">{block.reason}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          Bloqueado em {new Date(block.startedAt).toLocaleDateString('pt-BR')}
                          {block.endedAt ? ` | Liberado em ${new Date(block.endedAt).toLocaleDateString('pt-BR')}` : ' (Ativo)'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
