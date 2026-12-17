import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { getOnboardingStatus } from '@/modules/onboarding/server/onboarding-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { GestorOverview } from '@/app/painel/components/gestor-overview';
import { GlobalKpiCards } from '@/app/painel/components/global-kpi-cards';
import { CustodyDirectAlert } from '@/app/painel/components/custody-direct-alert';
import { QuickActionsGrid } from '@/app/painel/components/quick-actions-grid';
import { OnboardingBanner } from '@/app/painel/components/onboarding/onboarding-banner';
import { ROLE_CHECKLISTS } from '@/app/painel/components/onboarding/role-checklists';
import { computeOverviewMetrics } from '@/app/painel/overview-metrics';

const SUPORTE_COPY = {
  title: 'Visão Geral & Indicadores Globais',
  subtitle: 'Monitoramento em tempo real do ecossistema de parceiros, carteiras e taxa operacional.',
};
const OPERACAO_COPY = {
  title: 'Visão Geral da sua operação',
  subtitle: 'Acompanhe sua carteira, cobranças e atalhos de operação.',
};

function getOverviewCopy(role: string) {
  return role === 'SUPORTE' ? SUPORTE_COPY : OPERACAO_COPY;
}

export const metadata = { title: 'Visão Geral & Indicadores — KHROMA CRM' };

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
  const [onboarding, hierarchyData] = await Promise.all([getOnboardingStatus(session, checklist.length), listHierarchy(session)]);

  if (session.role === 'GESTOR') {
    const integrators =
      'integrators' in hierarchyData && Array.isArray(hierarchyData.integrators)
        ? hierarchyData.integrators
        : [];
    const team =
      'team' in hierarchyData && Array.isArray(hierarchyData.team) ? hierarchyData.team : [];

    return (
      <div className="flex flex-col gap-8">
        <OnboardingBanner
          userRole={session.role}
          completedSteps={onboarding.completedSteps}
          isDismissed={onboarding.isDismissed}
          progressPercent={onboarding.progressPercent}
        />
        <GestorOverview integrators={integrators} team={team} />
      </div>
    );
  }

  const managers =
    'managers' in hierarchyData && Array.isArray(hierarchyData.managers) ? hierarchyData.managers : [];
  const unassigned =
    'unassignedIntegrators' in hierarchyData && Array.isArray(hierarchyData.unassignedIntegrators)
      ? hierarchyData.unassignedIntegrators
      : [];

  const metrics = computeOverviewMetrics(managers, unassigned);

  const overviewCopy = getOverviewCopy(session.role);

  return (
    <div className="flex flex-col gap-8">
      <OnboardingBanner
        userRole={session.role}
        completedSteps={onboarding.completedSteps}
        isDismissed={onboarding.isDismissed}
        progressPercent={onboarding.progressPercent}
      />

      <div>
        <Heading as="h1" variant="h2">
          {overviewCopy.title}
        </Heading>
        <Text tone="secondary" className="mt-1">
          {overviewCopy.subtitle}
        </Text>
      </div>

      <GlobalKpiCards
        managersCount={managers.length}
        distributorsCount={metrics.distributorsCount}
        totalIntegrators={metrics.totalIntegrators}
        asaasIntegratorsCount={metrics.asaasIntegratorsCount}
        ownPaymentIntegratorsCount={metrics.ownPaymentIntegratorsCount}
        unassignedCount={unassigned.length}
      />

      {unassigned.length > 0 && <CustodyDirectAlert unassigned={unassigned} />}

      <QuickActionsGrid role={session.role} />
    </div>
  );
}
