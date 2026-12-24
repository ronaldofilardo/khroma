import type { ChargeStatus } from '@/modules/billing/domain/faturamento-enums';
import type { Session } from '@/server/session';
import { loadFaturamentoPageData } from '@/modules/billing/server/faturamento-page-read';
import { FaturamentoSections } from '../faturamento-sections';
import { loadSuporteHubTx, type FaturamentoRawParams } from '../faturamento-suporte-loader';

type FaturamentoContentProps = {
  readonly session: Session;
  readonly params: FaturamentoRawParams | undefined;
  readonly activePeriod: string;
  readonly currentPeriod: string | undefined;
  readonly currentStatus: string | undefined;
  readonly currentIntegratorId: string | undefined;
  readonly currentConsumerQuery: string | undefined;
};

export async function FaturamentoContent({
  session,
  params,
  activePeriod,
  currentPeriod,
  currentStatus,
  currentIntegratorId,
  currentConsumerQuery,
}: FaturamentoContentProps) {
  const { panelData, comodatoBoletos, suporteHub } = await loadFaturamentoPageData(
    session,
    {
      period: currentPeriod,
      chargeStatus: currentStatus ? ([currentStatus] as ChargeStatus[]) : undefined,
      integratorId: currentIntegratorId,
      consumerQuery: currentConsumerQuery,
    },
    (tx) => loadSuporteHubTx(tx, session, params, activePeriod),
  );

  return (
    <FaturamentoSections
      data={panelData}
      comodatoBoletos={comodatoBoletos}
      suporteHub={suporteHub}
      currentPeriod={currentPeriod}
      currentStatus={currentStatus}
      currentIntegratorId={currentIntegratorId}
      currentConsumerQuery={currentConsumerQuery}
    />
  );
}
