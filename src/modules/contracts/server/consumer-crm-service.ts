import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { CRM_ACCOUNT_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { enableCrmBaseLicense } from './consumer-crm-license-service';

export { CRM_APP_SERVICE_CODE, CRM_ACCOUNT_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

export async function lockConsumerAccount(
  tx: TenantTransaction,
  consumerAccountId: string,
): Promise<void> {
  if (typeof tx.$queryRaw !== 'function') return;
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
            code: { not: CRM_ACCOUNT_SERVICE_CODE },
            NOT: { isHardware: true, hasComodato: false },
          },
        },
        OR: [
          { parentItemId: null },
          {
            parentItem: {
              is: {
                status: 'LIGADO',
                deletedAt: null,
                OR: [
                  { isThirdPartyHardware: true },
                  { product: { is: { active: true, deletedAt: null } } },
                ],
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
        product: { is: { code: CRM_ACCOUNT_SERVICE_CODE } },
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
        data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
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
