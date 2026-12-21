import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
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
  if (session.role === 'ESTOQUISTA') {
    redirect('/painel/distribuicao/scanner');
  }
  if (session.role === 'SUPORTE') {
    return <SuporteDistribuicaoSection session={session} tab={resolvedParams.tab} />;
  }
  if (session.role !== 'GESTOR') {
    redirect('/painel');
  }

  const org = await getOrganizationHeaderInfo(session);
  if (!org?.isDistributor) {
    redirect('/painel');
  }

  return (
    <GestorDistribuicaoSection
      session={session}
      tab={resolvedParams.tab}
      requestCode={resolvedParams.requestCode}
    />
  );
}
