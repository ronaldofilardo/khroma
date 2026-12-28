'use client';

import { useEffect, useState } from 'react';
import { Drawer } from '@/design-system/primitives/drawer';
import { getConsumerEquipmentsAction } from './actions';
import { Heading } from '@/design-system/typography/heading';

type ConsumerEquipmentPayload = Awaited<ReturnType<typeof getConsumerEquipmentsAction>>;

type DrawerState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'success'; readonly data: ConsumerEquipmentPayload };

type Props = {
  readonly consumerAccountId: string | null;
  readonly onClose: () => void;
};

export function EquipmentStatusDrawer({ consumerAccountId, onClose }: Props) {
  const [state, setState] = useState<DrawerState>({ status: 'idle' });

  useEffect(() => {
    if (!consumerAccountId) {
      setState({ status: 'idle' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    getConsumerEquipmentsAction(consumerAccountId)
      .then((response) => {
        if (!cancelled) setState({ status: 'success', data: response });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error', message: 'Não foi possível carregar os equipamentos desta conta.' });
      });
    return () => { cancelled = true; };
  }, [consumerAccountId]);

  const subtitle = state.status === 'success' ? state.data.consumerName : state.status === 'loading' ? 'Carregando…' : undefined;

  return (
    <Drawer isOpen={Boolean(consumerAccountId)} onClose={onClose} size="lg" title="Equipamentos & Serviços" subtitle={subtitle} closeLabel="Fechar painel">
      {state.status === 'loading' && (
        <div role="status" aria-label="Buscando itens" aria-busy="true" className="space-y-3">
          <div className="h-16 animate-pulse rounded bg-[var(--surface-subtle)]" />
          <div className="h-24 animate-pulse rounded bg-[var(--surface-subtle)]" />
        </div>
      )}
      {state.status === 'error' && (
        <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {state.message}
        </div>
      )}
      {state.status === 'success' && (
        <div className="flex flex-col gap-4">
          <div>
            <Heading as="h3" variant="eyebrow" className="text-[var(--text-muted)]">Serviços contratados</Heading>
            <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] text-xs">
              {state.data.services.map((service) => (
                <div key={service.id} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text-primary)]">{service.productName}</span>
                    <span className="rounded bg-[var(--surface-inset)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                      {service.activationStatus}
                    </span>
                  </div>
                  <div className="mt-1 text-[var(--text-muted)]">Serial: {service.serialNumber ?? '—'}</div>
                  {service.confirmedBy && (
                    <div className="mt-1 text-xs text-[var(--text-secondary)]">
                      Confirmado por: <span className="font-semibold">{service.confirmedBy}</span>
                      {service.confirmationReason ? ` — "${service.confirmationReason}"` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {state.data.blocks.length > 0 && (
            <div>
              <Heading as="h3" variant="eyebrow" className="text-[var(--text-muted)]">Histórico de bloqueios</Heading>
              <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] text-xs">
                {state.data.blocks.map((block) => (
                  <div key={block.id} className="p-2">
                    <div className="font-medium text-[var(--status-danger-text)]">{block.reason}</div>
                    <div className="text-xs text-[var(--text-muted)]">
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
    </Drawer>
  );
}
