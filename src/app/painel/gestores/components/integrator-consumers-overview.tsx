'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { AssetGpsBadge } from '@/app/painel/components/asset-gps-badge';
import type { IntegratorConsumerOverviewDto } from '@/modules/hierarchy/server/gestor-integrator-overview-read';

function formatMoney(amount: number | null): string {
  if (amount === null) return '—';
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Acompanhamento pelo gestor/suporte de dados, financeiro e licenças dos consumidores finais. */
export function IntegratorConsumersOverview({
  consumers,
}: {
  readonly consumers: readonly IntegratorConsumerOverviewDto[];
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Consumidores Finais: Licenças, Financeiro e Instalação
      </Heading>
      <Text tone="secondary" className="mb-3 text-xs">
        Acompanhamento de licenças ativas/desligadas, última cobrança emitida ao cliente e ponto de instalação.
      </Text>

      {consumers.length === 0 ? (
        <Text tone="muted">Nenhum consumidor final cadastrado para este integrador.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Consumidor</th>
                <th className="py-2 pr-3">DDD</th>
                <th className="py-2 pr-3">Produtos / Seriais</th>
                <th className="py-2 pr-3">Licenças</th>
                <th className="py-2 pr-3">Última Cobrança</th>
                <th className="py-2 pr-3">Localização GPS</th>
              </tr>
            </thead>
            <tbody>
              {consumers.map((consumer) => (
                <tr key={consumer.id} className="border-b border-[var(--color-border-subtle)]">
                  <td className="py-2 pr-3">
                    <div className="font-medium">{consumer.name}</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">{consumer.documentMasked}</div>
                  </td>
                  <td className="py-2 pr-3">{consumer.ddd ?? '—'}</td>
                  <td className="py-2 pr-3">
                    <div>{consumer.products.join(', ') || '—'}</div>
                    {consumer.equipmentSerials.length > 0 && (
                      <div className="text-[11px] text-[var(--color-text-secondary)]">
                        S/N: {consumer.equipmentSerials.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="text-[var(--status-active-text)]">{consumer.licensesOn} ligada(s)</span>
                    {' · '}
                    <span className="text-[var(--color-text-secondary)]">{consumer.licensesOff} desligada(s)</span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="font-semibold">{formatMoney(consumer.latestChargeAmount)}</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">
                      {consumer.latestChargeStatus ?? 'Sem cobrança'}
                    </div>
                  </td>
                  <td className="py-2 pr-3">
                    <AssetGpsBadge
                      latitude={consumer.latitude}
                      longitude={consumer.longitude}
                      accuracyMeters={consumer.accuracyMeters}
                      addressSnapshot={consumer.addressSnapshot}
                      installedAt={consumer.installedAt}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
