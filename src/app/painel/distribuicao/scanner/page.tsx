import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { listOpenBatchesForScanner } from '@/modules/equipment/server/equipment-batch-read';
import { KhromaIconCircle } from '@/design-system/primitives/khroma-icon-circle';
import { ScannerView } from './components/ScannerView';
import type { OpenBatchCardData } from './types';
import { Heading } from '@/design-system/typography/heading';

export default async function ScannerPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  try {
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
      <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3">
        <KhromaIconCircle size="md">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V6a2 2 0 012-2h2M4 16v2a2 2 0 002 2h2m8-16h2a2 2 0 012 2v2m-4 12h2a2 2 0 002-2v-2M7 12h10" />
          </svg>
        </KhromaIconCircle>
        <div>
          <Heading as="h1" variant="page">
            Leitor de Estoque (Scanner QR Code)
          </Heading>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Conferência mobile contínua de remessas e equipamentos recebidos.
          </p>
        </div>
      </div>

      <ScannerView initialBatches={formattedBatches} />
    </div>
  );
}
