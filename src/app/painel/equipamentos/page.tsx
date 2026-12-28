import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { EquipamentosContent } from './components/equipamentos-content';
import { EquipamentosSkeleton } from './components/equipamentos-skeleton';
import { Heading } from '@/design-system/typography/heading';

export const metadata = {
  title: 'Meus Equipamentos',
};

export const dynamic = 'force-dynamic';

const LEGACY_TAB_BUCKET: Record<string, StockKpiBucket> = {
  transito: 'IN_TRANSIT',
  estoque: 'WITH_PARTNER',
  instalados: 'ACTIVE_AT_CLIENT',
};

export default async function IntegratorEquipamentosPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly tab?: string; readonly requestCode?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const resolvedParams = await searchParams;
  const initialRequestCode = resolvedParams.requestCode?.trim() || null;
  const rawTab = resolvedParams.tab?.trim() || '';
  const initialBucket: StockKpiBucket = LEGACY_TAB_BUCKET[rawTab] ?? 'ALL';
  const initialRequestsOpen = rawTab === 'solicitacoes';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <Heading as="h1" variant="page">
            Gestão de Equipamentos do Integrador
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Visão unificada por série: pedidos em aberto, cargas em trânsito, estoque em mãos, instalação, parcelas do comodato e licença.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Estoque Regional Consignado
        </span>
      </div>

      <Suspense fallback={<EquipamentosSkeleton />}>
        <EquipamentosContent
          session={session}
          initialBucket={initialBucket}
          initialRequestCode={initialRequestCode}
          initialRequestsOpen={initialRequestsOpen}
        />
      </Suspense>
    </div>
  );
}
