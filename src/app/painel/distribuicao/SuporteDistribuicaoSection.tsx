import type { Session } from '@/server/session';
import {
  getStockFormData,
  listBatches,
  listCentralAvailableStock,
} from '@/modules/equipment/server/equipment-stock-read';
import { listStockTracking } from '@/modules/equipment/server/stock-tracking-read';
import { listSuporteDispatchRequests } from '@/modules/equipment/server/suporte-request-read';
import { listScopedComodatoCharges } from '@/modules/billing/server/comodato-admin-read';
import { StockUnifiedView } from './stock-components/StockUnifiedView';

export async function SuporteDistribuicaoSection({ session, tab }: { readonly session: Session; readonly tab?: string }) {
  const [initialPage, batches, availableStock, formData, requests, comodatoBoletos] =
    await Promise.all([
      listStockTracking(session, { page: 1, pageSize: 50 }),
      listBatches(session),
      listCentralAvailableStock(session),
      getStockFormData(session),
      listSuporteDispatchRequests(session),
      listScopedComodatoCharges(session),
    ]);

  const formattedProducts = formData.products.map((prod) => ({
    id: prod.id,
    name: prod.name,
    code: prod.code,
    description: prod.description,
    companyId: prod.companyLinks[0]?.companyId ?? null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Rastreio Unificado de Estoque & Equipamentos
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Acompanhamento completo por série: entrada em lote, expedição, comodato, localização no cliente e licença.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Suporte Global Khroma
        </span>
      </div>

      <StockUnifiedView
        initialPage={initialPage}
        batches={batches}
        availableStock={availableStock}
        suppliers={formData.suppliers}
        products={formattedProducts}
        distributors={formData.distributors}
        requests={requests}
        comodatoBoletos={comodatoBoletos}
        initialTab={tab}
      />
    </div>
  );
}
