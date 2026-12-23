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

function findActivationCharge(
  groupCharges: readonly RawCharge[],
  kind: ChargeSplitKind,
  totalPaidOnAccount: number,
): GroupCharge | null {
  if (groupCharges.length === 0) return null;
  const views: GroupCharge[] = groupCharges
    .map((charge) => ({
      ...charge,
      priorPaidChargesCount:
        charge.status === 'PAGA' ? Math.max(totalPaidOnAccount - 1, 0) : totalPaidOnAccount,
    }))
    .filter((charge) => kind !== 'UNICO' || charge.priorPaidChargesCount === 0);

  if (views.length === 0) return null;
  const pending = views.find((charge) => resolveActivationStep(charge) !== 'ATIVO');
  return pending ?? views[0] ?? null;
}

function toActivationGroupDto(
  activation: GroupCharge,
  kind: ChargeSplitKind,
  step: ActivationWorkflowStep,
): ActivationGroupDto {
  const hasComodato = Array.isArray(activation.items) && activation.items.length > 0;
  return {
    kind,
    label: hasComodato ? 'Licença + Comodato' : chargeSplitLabel(kind),
    chargeId: activation.id,
    step,
    canReportPayment: canReportPayment(activation),
    boletoReference: activation.boletoReference ?? null,
    asaasChargeId: activation.asaasChargeId ?? null,
    asaasInvoiceUrl: activation.asaasInvoiceUrl ?? null,
    dueDate: activation.dueDate ? activation.dueDate.toISOString() : null,
    totalAmount: activation.totalAmount ? Number(String(activation.totalAmount)) : null,
    hasComodato,
  };
}

/** Agrega as cobranças da 1ª licença (única ou equipamentos × serviços). */
export function buildAccountActivation(
  charges: readonly RawCharge[],
  consumerAccountId: string,
  activationSplit: boolean,
): AccountActivation {
  const fromAccount = charges.filter(
    (charge) =>
      charge.consumerAccountId === consumerAccountId &&
      charge.channel !== 'INTEGRADOR_ASAAS' &&
      charge.status !== 'CANCELADA',
  );
  const totalPaidOnAccount = fromAccount.filter((charge) => charge.status === 'PAGA').length;
  const kinds: readonly ChargeSplitKind[] = activationSplit
    ? ['EQUIPAMENTO', 'SERVICO']
    : ['UNICO', 'SERVICO'];

  const groups: ActivationGroupDto[] = [];
  for (const kind of kinds) {
    const groupCharges = fromAccount.filter((charge) => charge.split === kind);
    const activation = findActivationCharge(groupCharges, kind, totalPaidOnAccount);
    if (activation === null) continue;
    const step = resolveActivationStep(activation);
    if (step === null) continue;
    groups.push(toActivationGroupDto(activation, kind, step));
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
