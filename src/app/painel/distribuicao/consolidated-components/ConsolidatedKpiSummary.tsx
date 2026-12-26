'use client';

import type { ConsolidatedTotalsDto } from '@/modules/equipment/server/consolidated-overview-types';
import { ConsolidatedKpiStrip, type ConsolidatedKpiCard } from './ConsolidatedKpiStrip';

type Props = {
  readonly totals: ConsolidatedTotalsDto;
};

export function ConsolidatedKpiSummary({ totals }: Props) {
  const cards: readonly ConsolidatedKpiCard[] = [
    {
      label: 'Estoque central',
      value: `${totals.centralStockTotal}`,
      detail: `${totals.centralStockFree} livre, ${totals.centralStockReserved} reservado`,
    },
    {
      label: 'Demanda pendente',
      value: `${totals.demandPendingTotal}`,
      detail: 'Pedidos no Suporte Central',
    },
    {
      label: 'Solicitado a fornecedores',
      value: `${totals.supplierSentTotal}`,
      detail: totals.supplierDraftTotal > 0 ? `${totals.supplierDraftTotal} em rascunho` : 'Nenhum em rascunho',
    },
    {
      label: 'Falta para atender',
      value: `${totals.shortageTotal}`,
      detail: totals.shortageTotal > 0 ? 'Exige pedido de compra' : 'Demanda coberta',
      highlightDanger: totals.shortageTotal > 0,
    },
    {
      label: 'Serviços ativos',
      value: `${totals.activeServicesTotal}`,
      detail: 'Licenças ativas em clientes',
    },
  ];

  return <ConsolidatedKpiStrip cards={cards} />;
}
