import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

/** Valida se o serviço escolhido pertence ao cardápio homologado do hardware pai. */
export async function assertParentCatalogMenu(
  tx: TenantTransaction,
  parent: {
    readonly isThirdPartyHardware?: boolean;
    readonly productId: string | null;
    readonly product: { readonly isHardware: boolean; readonly hasComodato: boolean } | null;
  },
  serviceProduct: { readonly id: string; readonly name: string },
): Promise<void> {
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
      `O serviço "${serviceProduct.name}" não está homologado no cardápio do equipamento pai selecionado.`,
      { productId: ['Serviço não homologado no cardápio do equipamento pai.'] },
    );
  }
}
