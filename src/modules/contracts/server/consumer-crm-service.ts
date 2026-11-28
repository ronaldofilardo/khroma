import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';

export const CRM_APP_SERVICE_CODE = 'KMS-0101';
export const CRM_APP_SERVICE_DESCRIPTION = 'Licença de Uso CRM / App Khroma';

export async function ensureConsumerAccountCrmService(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date = new Date(),
): Promise<{ readonly created: boolean; readonly contractItemId?: string }> {
  const existingCrmService = await tx.contractItem.findFirst({
    where: {
      consumerAccountId,
      product: { code: CRM_APP_SERVICE_CODE },
      deletedAt: null,
    },
    select: { id: true, status: true },
  });

  if (existingCrmService !== null) {
    return { created: false, contractItemId: existingCrmService.id };
  }

  const crmProduct = await tx.product.findFirst({
    where: { code: CRM_APP_SERVICE_CODE, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });

  if (crmProduct === null) {
    return { created: false };
  }

  const currentPrice = findCurrentLicensePrice(crmProduct.licensePrices, now);
  const canEnable = currentPrice !== null;

  const createdItem = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: crmProduct.id,
      parentItemId: null,
      description: CRM_APP_SERVICE_DESCRIPTION,
      status: canEnable ? 'LIGADO' : 'DESLIGADO',
      enabledAt: canEnable ? now : null,
      disabledAt: canEnable ? null : now,
    },
  });

  return { created: true, contractItemId: createdItem.id };
}
