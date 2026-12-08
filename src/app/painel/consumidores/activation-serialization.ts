import type { ActivationGroupDto } from './dto';
import type { RawCharge } from './raw-panel-types';
import {
  canReportPayment,
  resolveActivationStep,
  type ActivationWorkflowStep,
} from '@/modules/billing/domain/activation-workflow-rules';
import { chargeSplitLabel, type ChargeSplitKind } from '@/modules/billing/domain/charge-split';

export type AccountActivation = {
  readonly activationChargeId: string | null;
  readonly activationStep: ActivationWorkflowStep | null;
  readonly canReportPayment: boolean;
  readonly activationGroups: readonly ActivationGroupDto[];
};

type GroupCharge = RawCharge & { readonly priorPaidChargesCount: number };

function findActivationCharge(groupCharges: readonly RawCharge[], kind: ChargeSplitKind): GroupCharge | null {
  if (groupCharges.length === 0) return null;
  if (kind !== 'UNICO') {
    const charge = groupCharges[0];
    if (charge === undefined) return null;
    return { ...charge, priorPaidChargesCount: 0 };
  }
  const paidTotal = groupCharges.filter((charge) => charge.status === 'PAGA').length;
  const activation = groupCharges.find(
    (charge) => (charge.status === 'PAGA' ? paidTotal - 1 : paidTotal) === 0,
  );
  if (activation === undefined) return null;
  return {
    ...activation,
    priorPaidChargesCount: activation.status === 'PAGA' ? paidTotal - 1 : paidTotal,
  };
}

/** Agrega as cobranças da 1ª licença (única ou equipamentos × serviços). */
export function buildAccountActivation(
  charges: readonly RawCharge[],
  consumerAccountId: string,
  activationSplit: boolean,
): AccountActivation {
  const fromAccount = charges.filter(
    (charge) => charge.consumerAccountId === consumerAccountId && charge.status !== 'CANCELADA',
  );
  const kinds: readonly ChargeSplitKind[] = activationSplit ? ['EQUIPAMENTO', 'SERVICO'] : ['UNICO'];

  const groups: ActivationGroupDto[] = [];
  for (const kind of kinds) {
    const groupCharges = fromAccount.filter((charge) => charge.split === kind);
    const activation = findActivationCharge(groupCharges, kind);
    if (activation === null) continue;
    const step = resolveActivationStep(activation);
    if (step === null) continue;
    groups.push({
      kind,
      label: chargeSplitLabel(kind),
      chargeId: activation.id,
      step,
      canReportPayment: canReportPayment(activation),
    });
  }

  const pendingStep = groups.map((group) => group.step).find((step) => step !== 'ATIVO');
  const anyActive = groups.some((group) => group.step === 'ATIVO');

  return {
    activationChargeId: groups[0]?.chargeId ?? null,
    activationStep: pendingStep ?? (anyActive ? 'ATIVO' : null),
    canReportPayment: groups.some((group) => group.canReportPayment),
    activationGroups: groups,
  };
}
