'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { SupportConsumerTableRow } from '@/app/painel/gestores/components/support-consumer-table-row';
import type { SupportConsumerRow } from '@/modules/hierarchy/server/support-overview-mapper';

/** Visão geral do SUPORTE de consumidores finais: produto, equipamento, licença, valor e GPS. */
export function SupportConsumersTable({
  consumers,
  currentDdd,
  currentSearch,
}: {
  readonly consumers: readonly SupportConsumerRow[];
  readonly currentDdd?: string;
  readonly currentSearch?: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Consumidores Finais da Rede (até 50 registros)
          </Heading>
          <Text tone="secondary" className="text-xs">
            Gestor, integrador, produto, equipamento, licença, última cobrança e instalação GPS.
          </Text>
        </div>

        <form method="get" className="flex flex-wrap items-center gap-2">
          <input
            name="ddd"
            defaultValue={currentDdd ?? ''}
            placeholder="DDD (ex: 11)"
            maxLength={2}
            className="w-28 rounded border px-2.5 py-1 text-xs"
          />
          <input
            name="search"
            defaultValue={currentSearch ?? ''}
            placeholder="Buscar consumidor…"
            className="w-44 rounded border px-2.5 py-1 text-xs"
          />
          <Button type="submit" size="sm" variant="outline">
            Filtrar
          </Button>
        </form>
      </div>

      {consumers.length === 0 ? (
        <Text tone="muted">Nenhum consumidor encontrado para o filtro informado.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Consumidor</th>
                <th className="py-2 pr-3">Gestor / Integrador</th>
                <th className="py-2 pr-3">DDD</th>
                <th className="py-2 pr-3">Produtos / Equipamentos</th>
                <th className="py-2 pr-3">Licenças</th>
                <th className="py-2 pr-3">Sinal XEQMATE</th>
                <th className="py-2 pr-3">Última Cobrança</th>
                <th className="py-2 pr-3">Instalação GPS</th>
              </tr>
            </thead>
            <tbody>
              {consumers.map((row) => (
                <SupportConsumerTableRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
