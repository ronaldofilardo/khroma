type OverviewIntegrator = {
  readonly paymentFlow: string | null;
};

type OverviewManager = {
  readonly isDistributor: boolean;
  readonly integrators: readonly OverviewIntegrator[];
};

export type OverviewMetrics = {
  readonly totalIntegrators: number;
  readonly asaasIntegratorsCount: number;
  readonly ownPaymentIntegratorsCount: number;
  readonly distributorsCount: number;
};

export function computeOverviewMetrics(
  managers: readonly OverviewManager[],
  unassigned: readonly OverviewIntegrator[],
): OverviewMetrics {
  const allAssigned = managers.flatMap((mgr) => mgr.integrators);
  const totalIntegrators = allAssigned.length + unassigned.length;
  const asaasIntegratorsCount =
    allAssigned.filter((integ) => integ.paymentFlow === 'DIRETO').length +
    unassigned.filter((integ) => integ.paymentFlow === 'DIRETO').length;
  const ownPaymentIntegratorsCount = totalIntegrators - asaasIntegratorsCount;
  const distributorsCount = managers.filter((mgr) => mgr.isDistributor).length;

  return {
    totalIntegrators,
    asaasIntegratorsCount,
    ownPaymentIntegratorsCount,
    distributorsCount,
  };
}
