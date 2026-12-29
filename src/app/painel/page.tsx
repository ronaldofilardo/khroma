import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import PainelLoading from '@/app/painel/loading';
import { PainelOverviewContent } from '@/app/painel/components/overview/painel-overview-content';

export const metadata = { title: 'Visão Geral & Indicadores' };

export default async function OverviewPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role === 'ESTOQUISTA') {
    redirect('/painel/distribuicao/scanner');
  }
  if (session.role === 'PROCESSADOR') {
    redirect('/painel/processador');
  }

  return (
    <Suspense fallback={<PainelLoading />}>
      <PainelOverviewContent session={session} />
    </Suspense>
  );
}
