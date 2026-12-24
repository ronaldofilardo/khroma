import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { countAuditLogs, listAuditLogs } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { listAcceptanceReport } from '@/modules/compliance/server/acceptance-report-service';
import { listAcceptanceAuditHistory } from '@/modules/compliance/server/acceptance-audit-service';
import { listAsaasEvents, normalizeOutcomeFilter } from '@/modules/billing/server/asaas-events-read-service';
import { listLegalDocumentVersions } from '@/modules/compliance/server/legal-version-read-service';
import { listGuardianLinks } from '@/modules/compliance/server/guardian-link-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { AuditoriaTabs, type AuditoriaTab } from './auditoria-tabs';
import { AuditEventsTable } from './audit-events-table';
import { AcceptanceReportSection } from './acceptance-report-section';
import { AcceptanceAuditTable } from './acceptance-audit-table';
import { AsaasEventsTable } from './asaas-events-table';
import { LegalVersionsSection } from './legal-versions-section';
import { GuardianLinksSection } from './guardian-links-section';

export const metadata = { title: 'Trilha de Auditoria — KHROMA CRM' };

interface AuditoriaPageProps {
  readonly searchParams: Promise<{ readonly aba?: string; readonly outcome?: string }>;
}

function resolveActiveTab(rawTab: string | undefined, isSupport: boolean): AuditoriaTab {
  if (rawTab === 'juridico' && isSupport) return 'juridico';
  if (rawTab === 'asaas' && isSupport) return 'asaas';
  return rawTab === 'aceites' ? 'aceites' : 'eventos';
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
  if (!isSupport) {
    redirect('/painel');
  }
  const activeTab = resolveActiveTab(params.aba, isSupport);
  const outcomeFilter = normalizeOutcomeFilter(params.outcome);

  const [logs, eventCount, acceptanceReport, acceptanceAudit, asaasEvents, legalDocs, guardianLinks] =
    await Promise.all([
      activeTab === 'eventos' ? listAuditLogs(session) : Promise.resolve([]),
      activeTab === 'eventos' ? Promise.resolve(0) : countAuditLogs(session),
      listAcceptanceReport(session),
      activeTab === 'aceites' ? listAcceptanceAuditHistory(session) : Promise.resolve([]),
      activeTab === 'asaas' ? listAsaasEvents(session, outcomeFilter) : Promise.resolve([]),
      activeTab === 'juridico' ? listLegalDocumentVersions(session) : Promise.resolve([]),
      activeTab === 'juridico' ? listGuardianLinks(session) : Promise.resolve([]),
    ]);
  const displayedEventCount = activeTab === 'eventos' ? logs.length : eventCount;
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
        eventCount={displayedEventCount}
        pendingAcceptanceCount={pendingAcceptanceCount}
        showAsaasTab={isSupport}
      />

      {activeTab === 'eventos' ? (
        <AuditEventsTable logs={logs} />
      ) : activeTab === 'asaas' ? (
        <AsaasEventsTable events={asaasEvents} activeFilter={outcomeFilter} />
      ) : activeTab === 'juridico' ? (
        <div className="flex flex-col gap-6">
          <LegalVersionsSection documents={legalDocs} />
          <GuardianLinksSection links={guardianLinks} />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <AcceptanceReportSection rows={acceptanceReport} />
          <AcceptanceAuditTable records={acceptanceAudit} />
        </div>
      )}
    </div>
  );
}
