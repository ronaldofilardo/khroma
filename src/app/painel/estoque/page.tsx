import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import {
  listBatches,
  listStockInventory,
  getStockFormData,
} from '@/modules/equipment/server/equipment-stock-read';
import { listSuporteDispatchRequests } from '@/modules/equipment/server/suporte-request-read';
import { StockManagementView } from './components/StockManagementView';

export const metadata = {
  title: 'Gestão de Estoque Central & Lotes — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

export default async function EstoquePage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role === 'ESTOQUISTA') {
    redirect('/painel/estoque/scanner');
  }
  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const [batches, inventory, formData, requests] = await Promise.all([
    listBatches(session),
    listStockInventory(session),
    getStockFormData(session),
    listSuporteDispatchRequests(session),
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Gestão Central de Estoque & Lotes de Fabricação
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Entrada de lotes com fornecedores, custódia central Khroma e despacho fracionado por distribuidor regional.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Suporte Global Khroma
        </span>
      </div>

      <StockManagementView
        batches={batches}
        inventory={inventory}
        suppliers={formData.suppliers}
        products={formattedProducts}
        distributors={formData.distributors}
        requests={requests}
      />
    </div>
  );
}
