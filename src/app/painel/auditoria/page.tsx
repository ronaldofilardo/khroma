import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listAuditLogs } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { listAcceptanceReport } from '@/modules/compliance/server/acceptance-report-service';
import { listAcceptanceAuditHistory } from '@/modules/compliance/server/acceptance-audit-service';
import { listAsaasEvents, normalizeOutcomeFilter } from '@/modules/billing/server/asaas-events-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { AuditoriaTabs, type AuditoriaTab } from './auditoria-tabs';
import { AuditEventsTable } from './audit-events-table';
import { AcceptanceReportSection } from './acceptance-report-section';
import { AcceptanceAuditTable } from './acceptance-audit-table';
import { AsaasEventsTable } from './asaas-events-table';

export const metadata = { title: 'Trilha de Auditoria — KHROMA CRM' };

interface AuditoriaPageProps {
  readonly searchParams: Promise<{ readonly aba?: string; readonly outcome?: string }>;
}

export default async function AuditoriaPage({ searchParams }: AuditoriaPageProps) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  const params = await searchParams;
  const isSupport = session.role === 'SUPORTE';
  const activeTab: AuditoriaTab =
    params.aba === 'asaas' && isSupport ? 'asaas' : params.aba === 'aceites' ? 'aceites' : 'eventos';
  const outcomeFilter = normalizeOutcomeFilter(params.outcome);

  const [logs, acceptanceReport, acceptanceAudit, asaasEvents] = await Promise.all([
    listAuditLogs(session),
    listAcceptanceReport(session),
    listAcceptanceAuditHistory(session),
    isSupport && activeTab === 'asaas' ? listAsaasEvents(session, outcomeFilter) : Promise.resolve([]),
  ]);
  const pendingAcceptanceCount = acceptanceReport.filter((row) => row.pendingTypes.length > 0).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Trilha de Auditoria Global
        </Heading>
        <Text tone="secondary" className="mt-1">
          Eventos imutáveis (append-only) e auditoria de aceites eletrônicos por perfil para governança e conformidade LGPD.
        </Text>
      </div>

      <AuditoriaTabs
        activeTab={activeTab}
        eventCount={logs.length}
        pendingAcceptanceCount={pendingAcceptanceCount}
        showAsaasTab={isSupport}
      />

      {activeTab === 'eventos' ? (
        <AuditEventsTable logs={logs} />
      ) : activeTab === 'asaas' ? (
        <AsaasEventsTable events={asaasEvents} activeFilter={outcomeFilter} />
      ) : (
        <div className="flex flex-col gap-6">
          <AcceptanceReportSection rows={acceptanceReport} />
          <AcceptanceAuditTable records={acceptanceAudit} />
        </div>
      )}
    </div>
  );
}
