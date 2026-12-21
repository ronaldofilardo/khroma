'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { IntegratorConsumerOverviewDto } from '@/modules/hierarchy/server/gestor-integrator-overview-read';
import { IntegratorConsumerOverviewRow } from './integrator-consumer-overview-row';

/** Acompanhamento pelo gestor/suporte de parcelas (sem valores), licenças e instalação dos clientes. */
export function IntegratorConsumersOverview({
  integratorId,
  consumers,
}: {
  readonly integratorId: string;
  readonly consumers: readonly IntegratorConsumerOverviewDto[];
}) {
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const visible = onlyOverdue
    ? consumers.filter((entry) => entry.overdueBucket !== 'EM_DIA')
    : consumers;

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Clientes: Parcelas, Licenças e Instalação
          </Heading>
          <Text tone="secondary" className="text-xs">
            Situação de adimplência (sem valores cobrados), origem do pagamento e ponto de instalação.
          </Text>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={onlyOverdue}
            onChange={(event) => setOnlyOverdue(event.target.checked)}
          />
          Somente em atraso
        </label>
      </div>

      {visible.length === 0 ? (
        <Text tone="muted">
          {onlyOverdue
            ? 'Nenhum cliente com parcela em atraso.'
            : 'Nenhum consumidor final cadastrado para este integrador.'}
        </Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left text-[var(--text-muted)]">
                <th className="py-2 pr-3">Cliente</th>
                <th className="py-2 pr-3">DDD</th>
                <th className="py-2 pr-3">Produtos / Seriais</th>
                <th className="py-2 pr-3">Licenças</th>
                <th className="py-2 pr-3">Parcela / Status / Origem</th>
                <th className="py-2 pr-3">Localização GPS</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((consumer) => (
                <IntegratorConsumerOverviewRow
                  key={consumer.id}
                  integratorId={integratorId}
                  consumer={consumer}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
