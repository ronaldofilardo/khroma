import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listLegalDocuments } from '@/modules/compliance/server/compliance-service';
import { listGuardianLinks } from '@/modules/compliance/server/guardian-link-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ComplianceManager } from '@/app/painel/compliance/compliance-manager';
import { listAcceptanceReport } from '@/modules/compliance/server/acceptance-report-service';
import { AcceptanceReportSection } from '@/app/painel/compliance/acceptance-report-section';

export const metadata = { title: 'Compliance & Termos Jurídicos — KHROMA CRM' };

export default async function CompliancePage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  const documents = await listLegalDocuments(session);
  const guardianLinks =
    session.role === 'SUPORTE' ? await listGuardianLinks(session) : [];
  const acceptanceReport = session.role === 'SUPORTE' ? await listAcceptanceReport(session) : [];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Compliance, Termos & Proteção de Menores
        </Heading>
        <Text tone="secondary" className="mt-1">
          Versionamento formal de contratos, aceites e estrutura para menores e responsáveis legais (§6.9).
        </Text>
      </div>

      <ComplianceManager
        documents={documents}
        guardianLinks={guardianLinks}
        isSupport={session.role === 'SUPORTE'}
      />

      {session.role === 'SUPORTE' ? <AcceptanceReportSection rows={acceptanceReport} /> : null}
    </div>
  );
}
