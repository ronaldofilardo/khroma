import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';

/** Cria os serviços ligados como filhos do ativo recém-criado. */
export async function createLinkedServices(
  tx: TenantTransaction,
  session: Session,
  account: { readonly id: string },
  product: { readonly name: string },
  asset: { readonly id: string },
  serialNumber: string | null,
  serviceIds: readonly string[] | undefined,
  isLigado: boolean,
  now: Date,
): Promise<void> {
  if (serviceIds === undefined || serviceIds.length === 0) return;

  for (const serviceId of serviceIds) {
    const service = await tx.product.findFirst({
      where: { id: serviceId, deletedAt: null, active: true },
      select: {
        id: true,
        code: true,
        name: true,
        licensePrices: { orderBy: { validFrom: 'desc' } },
      },
    });
    if (!service || service.code === CRM_APP_SERVICE_CODE) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }

    const servicePrice = findCurrentLicensePrice(service.licensePrices, now);
    const canEnable = isLigado && servicePrice !== null;
    await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: service.id,
        parentItemId: asset.id,
        description: `Serviço ${service.name} (vinculado a ${product.name} S/N: ${serialNumber ?? 'N/A'})`,
        status: canEnable ? 'LIGADO' : 'DESLIGADO',
        enabledAt: canEnable ? now : null,
        disabledAt: canEnable ? null : now,
      },
    });
  }
}
