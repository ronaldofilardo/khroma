import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import PainelLoading from '@/app/painel/loading';
import { GestorDistribuicaoSection } from './GestorDistribuicaoSection';
import { SuporteDistribuicaoSection } from './SuporteDistribuicaoSection';

export const metadata = {
  title: 'Gestão de Estoque & Distribuição — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

export default async function DistribuicaoPage({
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

  const resolvedParams = await searchParams;
  if (session.role === 'ESTOQUISTA') redirect('/painel/distribuicao/scanner');
  if (session.role === 'SUPORTE') {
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
        <Suspense fallback={<PainelLoading />}>
          <SuporteDistribuicaoSection session={session} tab={resolvedParams.tab} />
        </Suspense>
      </div>
    );
  }
  if (session.role !== 'GESTOR') redirect('/painel');

  const org = await getOrganizationHeaderInfo(session);
  if (!org?.isDistributor) redirect('/painel');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Estoque de Distribuição & Custódia de Hardware
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Visão unificada por série: cargas do suporte, estoque local, pedidos de integradores, campo, comodato e licença.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Distribuidor Autorizado
        </span>
      </div>
      <Suspense fallback={<PainelLoading />}>
        <GestorDistribuicaoSection
          session={session}
          tab={resolvedParams.tab}
          requestCode={resolvedParams.requestCode}
        />
      </Suspense>
    </div>
  );
}
