export type ActivationChargePlan =
  | 'NO_OP'
  | 'CREATE_FIRST'
  | 'RECOMPOSE_DRAFT'
  | 'CREATE_COMPLEMENTARY';

export function resolveActivationChargePlan(input: {
  readonly hasServiceItems: boolean;
  readonly openDraftChargeId: string | null;
  readonly hasAnyActiveCharge: boolean;
  readonly hasUnbilledServices: boolean;
}): ActivationChargePlan {
  if (!input.hasServiceItems) return 'NO_OP';
  if (input.openDraftChargeId) return 'RECOMPOSE_DRAFT';
  if (!input.hasAnyActiveCharge) return 'CREATE_FIRST';
  if (input.hasUnbilledServices) return 'CREATE_COMPLEMENTARY';
  return 'NO_OP';
}
