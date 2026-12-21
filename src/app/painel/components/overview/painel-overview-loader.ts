import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { getGestorPortfolioHealth, type GestorPortfolioHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import {
  queryCoordenadorOverviewSummaryTx,
  queryFuncionarioOverviewSummaryTx,
  queryIntegratorOverviewSummaryTx,
} from '@/modules/contracts/server/painel-overview-summary-repository';
import {
  getOnboardingStatus,
  queryOnboardingStatusTx,
  type OnboardingStatusDto,
} from '@/modules/onboarding/server/onboarding-read-service';
import type { IntegratorOverviewProps } from './integrator-overview';
import type { FuncionarioOverviewProps } from './funcionario-overview';
import type { CoordenadorOverviewProps } from './coordenador-overview';

export type PainelOverviewPayload =
  | { readonly kind: 'GESTOR'; readonly health: GestorPortfolioHealthDto }
  | { readonly kind: 'SUPORTE'; readonly hierarchyData: Awaited<ReturnType<typeof listHierarchy>> }
  | { readonly kind: 'COORDENADOR'; readonly summary: CoordenadorOverviewProps }
  | { readonly kind: 'INTEGRADOR'; readonly summary: IntegratorOverviewProps }
  | { readonly kind: 'FUNCIONARIO'; readonly summary: FuncionarioOverviewProps };

export type PainelOverviewBundle = {
  readonly onboarding: OnboardingStatusDto;
  readonly overviewData: PainelOverviewPayload;
};

/** Carrega onboarding e indicadores da home em 1 única transação para perfis agregáveis. */
export async function loadPainelOverviewBundle(
  session: Session,
  checklistLength: number,
): Promise<PainelOverviewBundle> {
  if (session.role === 'INTEGRADOR') {
    assertAuthorized(session, 'conta:read');
    assertAuthorized(session, 'lead:read');
    return executeTenantTransaction(session, 'conta:read', async (tx) => {
      const [onboarding, summary] = await Promise.all([
        queryOnboardingStatusTx(tx, session, checklistLength),
        queryIntegratorOverviewSummaryTx(tx, session.organizationId),
      ]);
      return { onboarding, overviewData: { kind: 'INTEGRADOR', summary } };
    });
  }
  if (session.role === 'FUNCIONARIO') {
    assertAuthorized(session, 'conta:read');
    return executeTenantTransaction(session, 'conta:read', async (tx) => {
      const [onboarding, summary] = await Promise.all([
        queryOnboardingStatusTx(tx, session, checklistLength),
        queryFuncionarioOverviewSummaryTx(tx, session.organizationId),
      ]);
      return { onboarding, overviewData: { kind: 'FUNCIONARIO', summary } };
    });
  }
  if (session.role === 'COORDENADOR') {
    assertAuthorized(session, 'lead:read');
    return executeTenantTransaction(session, 'lead:read', async (tx) => {
      const [onboarding, summary] = await Promise.all([
        queryOnboardingStatusTx(tx, session, checklistLength),
        queryCoordenadorOverviewSummaryTx(tx, session),
      ]);
      return { onboarding, overviewData: { kind: 'COORDENADOR', summary } };
    });
  }
  const [onboarding, overviewData] = await Promise.all([
    getOnboardingStatus(session, checklistLength),
    session.role === 'GESTOR'
      ? getGestorPortfolioHealth(session).then((health): PainelOverviewPayload => ({ kind: 'GESTOR', health }))
      : listHierarchy(session).then((hierarchyData): PainelOverviewPayload => ({ kind: 'SUPORTE', hierarchyData })),
  ]);
  return { onboarding, overviewData };
}
