import type { HardwareCategory } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';

/** Valida se o equipamento pai é câmera e se o serviço pertence ao cardápio homologado. */
export async function assertParentCatalogMenu(
  tx: TenantTransaction,
  parent: {
    readonly isThirdPartyHardware?: boolean;
    readonly thirdPartyCategory?: HardwareCategory | null;
    readonly productId: string | null;
    readonly product: {
      readonly isHardware: boolean;
      readonly hardwareCategory?: HardwareCategory | null;
      readonly hasComodato: boolean;
    } | null;
  },
  serviceProduct: { readonly id: string; readonly code?: string | null; readonly name: string },
): Promise<void> {
  if (isAppPersonalizationServiceCode(serviceProduct.code)) {
    throw new ValidationError(
      'Personalização de APP (KMS-0101) é contratada apenas no nível da conta (1× por cliente).',
      { productId: ['KMS-0101 não pode ser vinculado a equipamento.'] },
    );
  }
  const eligible = canHardwareReceiveServices({
    isThirdPartyHardware: parent.isThirdPartyHardware,
    thirdPartyCategory: parent.thirdPartyCategory,
    isHardware: parent.product?.isHardware,
    hardwareCategory: parent.product?.hardwareCategory,
  });
  if (!eligible) {
    throw new ValidationError(
      'Somente câmeras podem receber serviços complementares.',
      { productId: ['Este equipamento não aceita serviços complementares.'] },
    );
  }
  if (parent.isThirdPartyHardware || parent.productId === null || !parent.product?.isHardware) {
    return;
  }

  const usesCatalogMenu =
    parent.product.hasComodato === true ||
    (await tx.productServiceLink.count({ where: { hardwareId: parent.productId } })) > 0;
  if (!usesCatalogMenu) return;

  const link = await tx.productServiceLink.findFirst({
    where: { hardwareId: parent.productId, serviceId: serviceProduct.id },
    select: { id: true },
  });
  if (link === null) {
    throw new ValidationError(
      `O serviço "${serviceProduct.name}" não está homologado no cardápio da câmera selecionada.`,
      { productId: ['Serviço não homologado no cardápio desta câmera.'] },
    );
  }
}
