import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { isAppPersonalizationServiceCode } from '@/modules/contracts/domain/hardware-service-eligibility-rules';

type ServiceRef = {
  readonly id: string;
  readonly code?: string | null;
  readonly name: string;
};

/**
 * Garante que KMS-0101 (Personalização de APP) seja exclusivo do nível de conta (1x por cliente)
 * e nunca seja vinculado a câmera individual nem como serviço compartilhado de kit.
 */
export async function assertAppPersonalizationRules(
  tx: TenantTransaction,
  input: {
    readonly consumerAccountId: string;
    readonly service: ServiceRef;
    readonly parentItemId: string | null;
    readonly equipmentKitId: string | null;
  },
): Promise<void> {
  if (!isAppPersonalizationServiceCode(input.service.code)) return;
  if (input.parentItemId !== null || input.equipmentKitId !== null) {
    throw new ValidationError(
      'Personalização de APP (KMS-0101) é contratada apenas uma vez no nível do cliente (avulsa na conta).',
      { productId: ['KMS-0101 não pode ser vinculado a câmera ou kit.'] },
    );
  }
  const existing = await tx.contractItem.findFirst({
    where: {
      consumerAccountId: input.consumerAccountId,
      productId: input.service.id,
      deletedAt: null,
    },
    select: { id: true },
  });
  if (existing !== null) {
    throw new ValidationError(
      'Personalização de APP (KMS-0101) já está contratada para este cliente.',
      { productId: ['Limite de 1 Personalização de APP por cliente.'] },
    );
  }
}

/** Verifica duplicidade de serviço avulso na conta (parentItemId = null, equipmentKitId = null). */
export async function findStandaloneServiceDuplicate(
  tx: TenantTransaction,
  consumerAccountId: string,
  productId: string,
): Promise<boolean> {
  const existing = await tx.contractItem.findFirst({
    where: {
      consumerAccountId,
      productId,
      parentItemId: null,
      equipmentKitId: null,
      deletedAt: null,
    },
    select: { id: true },
  });
  return existing !== null;
}

/** Verifica se um equipamento de kit já possui o mesmo serviço como compartilhado do kit. */
export async function findKitSharedServiceDuplicate(
  tx: TenantTransaction,
  equipmentKitId: string | null,
  productId: string,
): Promise<boolean> {
  if (!equipmentKitId) return false;
  const existing = await tx.contractItem.findFirst({
    where: {
      equipmentKitId,
      parentItemId: null,
      productId,
      deletedAt: null,
    },
    select: { id: true },
  });
  return existing !== null;
}
