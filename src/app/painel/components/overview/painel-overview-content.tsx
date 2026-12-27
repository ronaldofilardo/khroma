import type { Session } from '@/server/session';
import { GestorOverview } from '@/app/painel/components/gestor-overview';
import { OnboardingBanner } from '@/app/painel/components/onboarding/onboarding-banner';
import { FlowStepsStrip } from '@/app/painel/components/flow-guide/flow-steps-strip';
import { ROLE_CHECKLISTS } from '@/app/painel/components/onboarding/role-checklists';
import { IntegratorOverview } from '@/app/painel/components/overview/integrator-overview';
import { FuncionarioOverview } from '@/app/painel/components/overview/funcionario-overview';
import { CoordenadorOverview } from '@/app/painel/components/overview/coordenador-overview';
import { SuporteOverview } from '@/app/painel/components/overview/suporte-overview';
import {
  loadPainelOverviewBundle,
  type PainelOverviewPayload,
} from '@/app/painel/components/overview/painel-overview-loader';

function renderRoleOverview(overviewData: PainelOverviewPayload, role: string) {
  if (overviewData.kind === 'INTEGRADOR') return <IntegratorOverview {...overviewData.summary} />;
  if (overviewData.kind === 'FUNCIONARIO') return <FuncionarioOverview {...overviewData.summary} />;
  if (overviewData.kind === 'COORDENADOR') return <CoordenadorOverview {...overviewData.summary} />;
  if (overviewData.kind === 'GESTOR') {
    return <GestorOverview health={overviewData.health} />;
  }
  return <SuporteOverview hierarchyData={overviewData.hierarchyData} role={role} />;
}

export async function PainelOverviewContent({ session }: { readonly session: Session }) {
  const checklist = ROLE_CHECKLISTS[session.role] ?? [];
  const { onboarding, overviewData } = await loadPainelOverviewBundle(session, checklist.length);

  return (
    <div className="flex flex-col gap-8">
      <OnboardingBanner
        userRole={session.role}
        completedSteps={onboarding.completedSteps}
        isDismissed={onboarding.isDismissed}
        progressPercent={onboarding.progressPercent}
      />
      <FlowStepsStrip userId={session.userId} userRole={session.role} />
      {renderRoleOverview(overviewData, session.role)}
    </div>
  );
}
