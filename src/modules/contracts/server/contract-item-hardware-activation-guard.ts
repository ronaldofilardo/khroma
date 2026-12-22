import type { HardwareCategory } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { canHardwareReceiveServices } from '@/modules/contracts/domain/hardware-service-eligibility-rules';

/**
 * Para câmeras (que aceitam serviços complementares), impede que fiquem sem serviço
 * nem cobrança. Não-câmeras (chip, roteador, totem, painel) podem ativar sem serviço.
 */
export async function assertHardwareHasActiveServiceOrCharge(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly assetId: string;
    readonly equipmentKitId: string | null;
    readonly activationChargeId: string | null;
    readonly isHardware?: boolean | null;
    readonly hardwareCategory?: HardwareCategory | null;
    readonly isThirdPartyHardware?: boolean | null;
    readonly thirdPartyCategory?: HardwareCategory | null;
  },
): Promise<void> {
  if (params.activationChargeId !== null || typeof tx.contractItem?.count !== 'function') return;
  if (!canHardwareReceiveServices(params)) return;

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
      'Vincule ao menos um serviço Khroma a esta câmera antes de ativar a licença.',
    );
  }
}
