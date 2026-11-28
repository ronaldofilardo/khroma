import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { listOpenBatchesForScanner } from '@/modules/equipment/server/equipment-batch-read';
import { ScannerView } from './components/ScannerView';
import type { OpenBatchCardData } from './types';

export default async function ScannerPage() {
  let session;
  try {
    session = await authenticateRequest();
    assertAuthorized(session, 'equipment:stock-entry');
  } catch {
    redirect('/painel');
  }

  const rawBatches = await listOpenBatchesForScanner(session);
  const formattedBatches: OpenBatchCardData[] = rawBatches.map((batch) => ({
    id: batch.id,
    code: batch.code,
    status: batch.status,
    expectedQuantity: batch.expectedQuantity,
    supplierName: batch.supplier.name,
    productCode: batch.product?.code ?? 'N/D',
    productName: batch.product?.name ?? 'Hardware Avulso',
    inventories: batch.inventories.map((inv) => ({
      id: inv.id,
      serialNumber: inv.serialNumber,
      createdAt: inv.createdAt,
    })),
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="border-b border-[var(--color-border-subtle)] pb-3">
        <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
          📲 Leitor de Estoque (Scanner QR Code)
        </h1>
        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
          Conferência mobile contínua de remessas e equipamentos recebidos.
        </p>
      </div>

      <ScannerView initialBatches={formattedBatches} />
    </div>
  );
}
