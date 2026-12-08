import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

type ToggleableAsset = {
  readonly consumerAccountId: string;
  readonly parentItemId: string | null;
  readonly equipmentComboId?: string | null;
  readonly serialNumber?: string | null;
  readonly product: { readonly active: boolean; readonly isHardware?: boolean };
};

/**
 * Pré-condições de ligar a licença (Sprint D): produto aprovado e, para
 * serviço vinculado, equipamento pai ligado e aprovado. Desligar não valida.
 */
export async function assertAssetCanBeEnabled(
  tx: TenantTransaction,
  asset: ToggleableAsset,
  desiredStatus: string,
): Promise<void> {
  if (desiredStatus !== 'LIGADO') return;

  if (asset.parentItemId !== null) {
    const parent = await tx.contractItem.findFirst({
      where: {
        id: asset.parentItemId,
        consumerAccountId: asset.consumerAccountId,
        deletedAt: null,
        status: 'LIGADO',
        product: { is: { active: true, deletedAt: null } },
      },
      select: { id: true },
    });
    if (parent === null) {
      throw new ValidationError('Ative primeiro o equipamento associado a este serviço.', {
        status: ['O serviço só pode ser ativado com o equipamento pai ativo e aprovado.'],
      });
    }
  }

  if (asset.parentItemId === null && asset.equipmentComboId && !asset.product.isHardware) {
    const activeComboHardware = await tx.contractItem.findFirst({
      where: {
        equipmentComboId: asset.equipmentComboId,
        consumerAccountId: asset.consumerAccountId,
        deletedAt: null,
        status: 'LIGADO',
        serialNumber: { not: null },
        product: { is: { isHardware: true, active: true, deletedAt: null } },
      },
      select: { id: true },
    });
    if (activeComboHardware === null) {
      throw new ValidationError('Ative primeiro ao menos um equipamento desta personalização.', {
        status: ['O serviço compartilhado exige ao menos um equipamento ativo na personalização.'],
      });
    }
  }

  if (!asset.product.active) {
    throw new ValidationError('O produto ainda não está aprovado e ativo no catálogo.', {
      status: ['Aguarde a aprovação do produto pelo Suporte.'],
    });
  }

  if (asset.product.isHardware && (!asset.serialNumber || asset.serialNumber.trim().length === 0)) {
    throw new ValidationError('Equipamento aguardando remessa. Vincule o número de série (S/N) antes de ativar.', {
      status: ['Aguardando recebimento da remessa e vínculo de S/N.'],
    });
  }
}
