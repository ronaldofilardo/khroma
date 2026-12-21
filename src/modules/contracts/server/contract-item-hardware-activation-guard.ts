import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

/** Impede que um hardware sem serviço ligado nem cobrança fique preso em `AGUARDANDO_PAGAMENTO`. */
export async function assertHardwareHasActiveServiceOrCharge(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly assetId: string;
    readonly equipmentKitId: string | null;
    readonly activationChargeId: string | null;
  },
): Promise<void> {
  if (params.activationChargeId !== null || typeof tx.contractItem?.count !== 'function') return;

  const orScope = params.equipmentKitId
    ? [{ parentItemId: params.assetId }, { equipmentKitId: params.equipmentKitId }]
    : [{ parentItemId: params.assetId }];

  const linkedServicesCount = await tx.contractItem.count({
    where: {
      organizationId: params.organizationId,
      consumerAccountId: params.consumerAccountId,
      status: 'LIGADO',
      deletedAt: null,
      product: { is: { isHardware: false } },
      OR: orScope,
    },
  });

  if (linkedServicesCount === 0) {
    throw new ValidationError(
      'Vincule ao menos um serviço Khroma a este equipamento antes de ativar a licença.',
    );
  }
}
