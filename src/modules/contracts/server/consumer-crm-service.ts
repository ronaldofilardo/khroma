import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';
import {
  CRM_APP_SERVICE_CODE,
  CRM_APP_SERVICE_DESCRIPTION,
} from '@/modules/contracts/domain/consumer-crm';

export { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

export async function lockConsumerAccount(
  tx: TenantTransaction,
  consumerAccountId: string,
): Promise<void> {
  await tx.$queryRaw`
    SELECT "id" FROM "consumer_accounts"
    WHERE "id" = ${consumerAccountId}::uuid
    FOR UPDATE
  `;
}

export async function reconcileConsumerAccountCrmService(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date = new Date(),
): Promise<void> {
  await lockConsumerAccount(tx, consumerAccountId);

  const [eligibleAsset, crmItems] = await Promise.all([
    tx.contractItem.findFirst({
      where: {
        consumerAccountId,
        deletedAt: null,
        status: 'LIGADO',
        product: {
          is: {
            active: true,
            deletedAt: null,
            code: { not: CRM_APP_SERVICE_CODE },
          },
        },
        OR: [
          { parentItemId: null },
          {
            parentItem: {
              is: {
                status: 'LIGADO',
                deletedAt: null,
                product: { is: { active: true, deletedAt: null } },
              },
            },
          },
        ],
      },
      select: { id: true },
    }),
    tx.contractItem.findMany({
      where: {
        consumerAccountId,
        deletedAt: null,
        product: { is: { code: CRM_APP_SERVICE_CODE } },
      },
      select: { id: true, status: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  if (crmItems.length > 1) {
    throw new ConflictError('A conta possui mais de uma licença básica do CRM.');
  }

  const existing = crmItems[0];
  if (eligibleAsset === null) {
    if (existing?.status === 'LIGADO') {
      await tx.contractItem.update({
        where: { id: existing.id },
        data: { status: 'DESLIGADO', disabledAt: now },
      });
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'DISABLE_CRM_BASE_LICENSE',
        entityType: 'ContractItem',
        entityId: existing.id,
        before: { status: existing.status },
        after: { status: 'DESLIGADO', reason: 'NO_ACTIVE_APPROVED_ITEMS' },
      });
    }
    return;
  }

  await enableCrmBaseLicense(tx, session, consumerAccountId, existing, now);
}

async function enableCrmBaseLicense(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  existing: { readonly id: string; readonly status: string } | undefined,
  now: Date,
): Promise<void> {
  const crmProduct = await tx.product.findFirst({
    where: { code: CRM_APP_SERVICE_CODE, active: true, deletedAt: null },
    select: {
      id: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  if (crmProduct === null) {
    throw new ValidationError('A licença básica do CRM não está aprovada e ativa no catálogo.');
  }

  const currentPrice = findCurrentLicensePrice(crmProduct.licensePrices, now);
  if (currentPrice === null) {
    throw new ValidationError('A licença básica do CRM não possui preço vigente.');
  }

  if (existing?.status === 'LIGADO') return;

  if (existing !== undefined) {
    await tx.contractItem.update({
      where: { id: existing.id },
      data: { status: 'LIGADO', enabledAt: now, disabledAt: null },
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'ENABLE_CRM_BASE_LICENSE',
      entityType: 'ContractItem',
      entityId: existing.id,
      before: { status: existing.status },
      after: { status: 'LIGADO', reason: 'ACTIVE_APPROVED_ITEM' },
    });
    return;
  }

  const created = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: crmProduct.id,
      parentItemId: null,
      description: CRM_APP_SERVICE_DESCRIPTION,
      status: 'LIGADO',
      enabledAt: now,
      disabledAt: null,
    },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_CRM_BASE_LICENSE',
    entityType: 'ContractItem',
    entityId: created.id,
    after: { consumerAccountId, productCode: CRM_APP_SERVICE_CODE, status: 'LIGADO' },
  });
}
