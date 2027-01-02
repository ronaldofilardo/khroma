import type { ActivationConfirmedBy } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
import { countPriorPaidCharges } from './prior-paid-charges';
import { activateServicesForCharge } from './service-activation-service';
import { confirmComodatoInstallmentsForChargeInTx } from './activation-comodato-sync';

type ActivationChargeRef = {
  readonly id: string;
  readonly organizationId: string;
  readonly consumerAccountId: string;
  readonly split?: string;
};

type ActivationResult = {
  readonly isFirstLicense: boolean;
  readonly activatedCount: number;
  readonly activatedIds: string[];
  readonly pendingLocationCount: number;
  readonly pendingLocationIds: string[];
};

const EMPTY_ACTIVATION: ActivationResult = {
  isFirstLicense: false,
  activatedCount: 0,
  activatedIds: [],
  pendingLocationCount: 0,
  pendingLocationIds: [],
};

/**
 * Unifica a ativação da 1ª licença e confirmação de parcelas de comodato
 * para quitação manual (SUPORTE) e quitação automática (webhook Asaas).
 */
export async function activateFirstLicenseIfApplicable(
  tx: TenantTransaction,
  charge: ActivationChargeRef,
  params: {
    readonly confirmedBy: ActivationConfirmedBy;
    readonly reason: string;
    readonly actorUserId: string | null;
    readonly locationBypassReason?: string | null;
    readonly now: Date;
    readonly force?: boolean;
  },
): Promise<ActivationResult> {
  if (!params.force) {
    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    if (!isActivationCharge({ priorPaidChargesCount, split: charge.split })) {
      return EMPTY_ACTIVATION;
    }
  }

  const activation = await activateServicesForCharge(
    tx,
    charge,
    params.confirmedBy,
    params.reason,
    params.actorUserId,
    params.locationBypassReason,
  );
  await confirmComodatoInstallmentsForChargeInTx(tx, {
    chargeId: charge.id,
    now: params.now,
    reason: params.reason,
    actorUserId: params.actorUserId ?? charge.organizationId,
  });

  return {
    isFirstLicense: true,
    ...activation,
  };
}
