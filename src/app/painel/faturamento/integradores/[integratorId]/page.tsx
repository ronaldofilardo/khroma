import { notFound, redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { NotFoundError, ValidationError } from '@/server/errors';
import { getIntegratorHistory, type IntegratorHistoryTab } from '@/modules/billing/server/integrator-history-read-service';
import { IntegratorHistoryHeaderCard } from './integrator-history-header';
import { IntegratorHistoryTabs } from './integrator-history-tabs';
import { IntegratorHistoryContent } from './integrator-history-content';

export const metadata = { title: 'Histórico do Integrador — KHROMA CRM' };

type PageProps = {
  readonly params: Promise<{ readonly integratorId: string }>;
  readonly searchParams?: Promise<{ readonly historyTab?: string; readonly page?: string }>;
};

export default async function IntegratorHistoryPage({ params, searchParams }: PageProps) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'SUPORTE') redirect('/painel/faturamento');

  const { integratorId } = await params;
  const query = searchParams ? await searchParams : undefined;
  const historyTab = (typeof query?.historyTab === 'string' ? query.historyTab : 'auditoria') as IntegratorHistoryTab;
  const rawPage = typeof query?.page === 'string' ? Number(query.page) : 1;

  let data;
  try {
    data = await getIntegratorHistory(session, {
      integratorId,
      tab: historyTab,
      page: Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1,
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) notFound();
    throw error;
  }

  return (
    <div className="flex flex-col gap-6">
      <IntegratorHistoryHeaderCard header={data.header} />
      <IntegratorHistoryTabs
        integratorId={data.header.id}
        activeTab={data.tab}
        counts={data.header.counts}
        page={data.page}
        totalPages={data.totalPages}
      />
      <IntegratorHistoryContent data={data} />
    </div>
  );
}
