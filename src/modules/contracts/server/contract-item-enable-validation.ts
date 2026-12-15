import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

type ToggleableAsset = {
  readonly consumerAccountId: string;
  readonly parentItemId: string | null;
  readonly equipmentKitId?: string | null;
  readonly serialNumber?: string | null;
  readonly isThirdPartyHardware?: boolean;
  readonly product: { readonly active: boolean; readonly isHardware?: boolean } | null;
};

async function assertParentEnabled(tx: TenantTransaction, asset: ToggleableAsset): Promise<void> {
  if (asset.parentItemId === null) return;
  const parent = await tx.contractItem.findFirst({
    where: {
      id: asset.parentItemId,
      consumerAccountId: asset.consumerAccountId,
      deletedAt: null,
      OR: [
        { isThirdPartyHardware: true },
        { serialNumber: { not: null }, product: { is: { active: true, deletedAt: null } } },
        { status: 'LIGADO', product: { is: { active: true, deletedAt: null } } },
      ],
    },
    select: { id: true },
  });
  if (parent === null) {
    throw new ValidationError('Associe primeiro o número de série (S/N) ao equipamento deste serviço.', {
      status: ['O serviço só pode solicitar a 1ª licença com o equipamento pai associado a um S/N.'],
    });
  }
}

async function assertKitHardwareEnabled(tx: TenantTransaction, asset: ToggleableAsset): Promise<void> {
  if (asset.parentItemId !== null || !asset.equipmentKitId || asset.product?.isHardware) return;
  const readyKitHardware = await tx.contractItem.findFirst({
    where: {
      equipmentKitId: asset.equipmentKitId,
      consumerAccountId: asset.consumerAccountId,
      deletedAt: null,
      OR: [
        { isThirdPartyHardware: true },
        { serialNumber: { not: null }, product: { is: { isHardware: true, active: true, deletedAt: null } } },
        { status: 'LIGADO', serialNumber: { not: null }, product: { is: { isHardware: true, active: true, deletedAt: null } } },
      ],
    },
    select: { id: true },
  });
  if (readyKitHardware === null) {
    throw new ValidationError('Associe primeiro o número de série (S/N) a ao menos um equipamento deste kit.', {
      status: ['O serviço compartilhado exige ao menos um equipamento com S/N associado no kit.'],
    });
  }
}

/** Pré-condições de ligar a licença (Sprint D): produto aprovado e equipamento pai/kit ativo. */
export async function assertAssetCanBeEnabled(
  tx: TenantTransaction,
  asset: ToggleableAsset,
  desiredStatus: string,
): Promise<void> {
  if (desiredStatus !== 'LIGADO') return;

  await assertParentEnabled(tx, asset);
  await assertKitHardwareEnabled(tx, asset);

  if (!asset.isThirdPartyHardware && !asset.product?.active) {
    throw new ValidationError('O produto ainda não está aprovado e ativo no catálogo.', {
      status: ['Aguarde a aprovação do produto pelo Suporte.'],
    });
  }
  if (asset.product?.isHardware && (!asset.serialNumber || asset.serialNumber.trim().length === 0)) {
    throw new ValidationError(
      'Equipamento aguardando remessa. Vincule o número de série (S/N) antes de ativar.',
      { status: ['Aguardando recebimento da remessa e vínculo de S/N.'] },
    );
  }
}
