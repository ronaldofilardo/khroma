import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getOnboardingStatus } from '@/modules/onboarding/server/onboarding-service';
import { GestorOverview } from '@/app/painel/components/gestor-overview';
import { OnboardingBanner } from '@/app/painel/components/onboarding/onboarding-banner';
import { ROLE_CHECKLISTS } from '@/app/painel/components/onboarding/role-checklists';
import { IntegratorOverview } from '@/app/painel/components/overview/integrator-overview';
import { FuncionarioOverview } from '@/app/painel/components/overview/funcionario-overview';
import { CoordenadorOverview } from '@/app/painel/components/overview/coordenador-overview';
import { SuporteOverview } from '@/app/painel/components/overview/suporte-overview';
import {
  loadPainelOverviewData,
  type PainelOverviewPayload,
} from '@/app/painel/components/overview/painel-overview-loader';

export const metadata = { title: 'Visão Geral & Indicadores — KHROMA CRM' };

function renderRoleOverview(overviewData: PainelOverviewPayload, role: string) {
  if (overviewData.kind === 'INTEGRADOR') return <IntegratorOverview {...overviewData.summary} />;
  if (overviewData.kind === 'FUNCIONARIO') return <FuncionarioOverview {...overviewData.summary} />;
  if (overviewData.kind === 'COORDENADOR') return <CoordenadorOverview {...overviewData.summary} />;
  if (overviewData.kind === 'GESTOR') {
    const { hierarchyData } = overviewData;
    const integrators =
      'integrators' in hierarchyData && Array.isArray(hierarchyData.integrators) ? hierarchyData.integrators : [];
    const team = 'team' in hierarchyData && Array.isArray(hierarchyData.team) ? hierarchyData.team : [];
    return <GestorOverview integrators={integrators} team={team} />;
  }
  return <SuporteOverview hierarchyData={overviewData.hierarchyData} role={role} />;
}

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

  const checklist = ROLE_CHECKLISTS[session.role] ?? [];
  const [onboarding, overviewData] = await Promise.all([
    getOnboardingStatus(session, checklist.length),
    loadPainelOverviewData(session),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <OnboardingBanner
        userRole={session.role}
        completedSteps={onboarding.completedSteps}
        isDismissed={onboarding.isDismissed}
        progressPercent={onboarding.progressPercent}
      />
      {renderRoleOverview(overviewData, session.role)}
    </div>
  );
}
