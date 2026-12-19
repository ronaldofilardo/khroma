import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryIntegratorBillingCardsTx } from '@/modules/billing/server/faturamento-integrator-cards-service';
import { queryClosingBatchPreviewTx } from '@/modules/billing/server/closing-batch-preview-service';
import { queryOpenDisputesForManagerTx } from '@/modules/billing/server/closing-dispute-read-service';
import type { Session } from '@/server/session';
import type { SuporteHubData } from './faturamento-sections';
import type { FaturamentoTab } from './faturamento-tabs-nav';
import type { ClosingSubtab } from './closing-hub-section';

export type FaturamentoRawParams = {
  readonly tab?: string;
  readonly subtab?: string;
  readonly period?: string;
  readonly status?: string;
  readonly integratorId?: string;
  readonly consumerQuery?: string;
  readonly search?: string;
  readonly managerId?: string;
  readonly settlementDay?: string;
  readonly cardStatus?: string;
};

const VALID_TABS = new Set<FaturamentoTab>(['visao-geral', 'ativacoes', 'fechamento', 'carteira']);
const VALID_SUBTABS = new Set<ClosingSubtab>(['geracao', 'boletos', 'contestacoes']);

function pickStr(val: string | undefined): string | undefined {
  return typeof val === 'string' && val.length > 0 ? val : undefined;
}

export async function loadSuporteHubTx(
  tx: TenantTransaction,
  session: Session,
  params: FaturamentoRawParams | undefined,
  activePeriod: string,
): Promise<SuporteHubData | null> {
  if (session.role !== 'SUPORTE') return null;

  const tabParam = params?.tab as FaturamentoTab;
  const subParam = params?.subtab as ClosingSubtab;
  const search = pickStr(params?.search);
  const managerId = pickStr(params?.managerId);
  const settlementDay = pickStr(params?.settlementDay);
  const cardStatus = pickStr(params?.cardStatus);

  const [cardsResult, preview, disputes] = await Promise.all([
    queryIntegratorBillingCardsTx(tx, { period: activePeriod, search, managerId, settlementDay, cardStatus }),
    queryClosingBatchPreviewTx(tx, { period: activePeriod }),
    queryOpenDisputesForManagerTx(tx, session),
  ]);

  return {
    tab: VALID_TABS.has(tabParam) ? tabParam : 'visao-geral',
    subtab: VALID_SUBTABS.has(subParam) ? subParam : 'geracao',
    period: cardsResult.period,
    cards: cardsResult.cards,
    managers: cardsResult.managers,
    preview,
    disputes,
    search,
    managerId,
    settlementDay,
    cardStatus,
  };
}
