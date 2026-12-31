'use client';

import { useState } from 'react';
import {
  getDistributorStockSerialDetailAction,
  listDistributorStockTrackingAction,
} from '@/modules/equipment/server/distributor-stock-tracking-action';
import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import { useStockTrackingState } from '@/app/painel/distribuicao/stock-components/useStockTrackingState';
import { StockSerialDrawer } from '@/app/painel/distribuicao/stock-components/StockSerialDrawer';
import type { IntegratorOptionDto } from '../types';
import { DistributorStockTrackingTab } from './DistributorStockTrackingTab';
import { GestorPortfolioRequestsTable, type PortfolioRequestRowDto } from './GestorPortfolioRequestsTable';

type ProductOption = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };

export function GestorPortfolioHardwareView({
  initialPage,
  integrators,
  hardwareProducts,
  requests,
  initialRequestCode,
}: {
  readonly initialPage: StockTrackingPageDto;
  readonly integrators: readonly IntegratorOptionDto[];
  readonly hardwareProducts: readonly ProductOption[];
  readonly requests: readonly PortfolioRequestRowDto[];
  readonly initialRequestCode: string | null;
}) {
  const [activeTab, setActiveTab] = useState<'stock' | 'requests'>('stock');
  const tracking = useStockTrackingState(initialPage, {
    listAction: listDistributorStockTrackingAction,
    detailAction: getDistributorStockSerialDetailAction,
    initialSearch: initialRequestCode ?? '',
    initialBucket: 'ALL',
  });

  function handleSelectRequestCode(code: string) {
    setActiveTab('stock');
    tracking.setSearchDraft(code);
    tracking.updateQuery({ search: code, bucket: 'ALL' });
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" className="flex gap-2 border-b border-[var(--color-border-subtle)] pb-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stock'}
          onClick={() => setActiveTab('stock')}
          className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold ${activeTab === 'stock' ? 'bg-[var(--accent-brand)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'}`}
        >
          Rastreio por Série ({initialPage.totalCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'requests'}
          onClick={() => setActiveTab('requests')}
          className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold ${activeTab === 'requests' ? 'bg-[var(--accent-brand)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'}`}
        >
          Pedidos dos Integradores ({requests.length})
        </button>
      </div>

      {activeTab === 'stock' ? (
        <DistributorStockTrackingTab
          tracking={tracking}
          products={hardwareProducts}
          integrators={integrators}
          onSelectRequestCode={handleSelectRequestCode}
        />
      ) : (
        <GestorPortfolioRequestsTable requests={requests} onSelectRequestCode={handleSelectRequestCode} />
      )}

      <StockSerialDrawer
        state={tracking.detailState}
        onClose={tracking.closeSerialDetail}
        onSelectSerial={(sn) => { void tracking.openSerialDetail(sn); }}
      />
    </div>
  );
}
