import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import {
  CRM_ACCOUNT_SERVICE_CODE,
  CRM_APP_SERVICE_DESCRIPTION,
} from '@/modules/contracts/domain/consumer-crm';

/**
 * Licença básica do CRM (KMC-0101): ativação auditada da base da conta
 * consumidora durante a reconciliação de CRM.
 */
export async function enableCrmBaseLicense(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  existing: { readonly id: string; readonly status: string } | undefined,
  now: Date,
): Promise<void> {
  const crmProduct = await tx.product.findFirst({
    where: { code: CRM_ACCOUNT_SERVICE_CODE, active: true, deletedAt: null },
    select: {
      id: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  if (crmProduct === null) {
    throw new ValidationError('A licença básica do CRM não está aprovada e ativa no catálogo.');
  }

  const account = typeof tx.consumerAccount?.findUnique === 'function'
    ? await tx.consumerAccount.findUnique({ where: { id: consumerAccountId }, select: { contractTermMonths: true } })
    : null;
  const currentPrice = findCurrentLicensePrice(crmProduct.licensePrices, now, account?.contractTermMonths ?? 24);
  if (currentPrice === null) {
    throw new ValidationError('A licença básica do CRM não possui preço vigente.');
  }

  if (existing?.status === 'LIGADO') return;

  if (existing !== undefined) {
    await tx.contractItem.update({
      where: { id: existing.id },
      data: {
        status: 'LIGADO',
        activationStatus: 'AGUARDANDO_PAGAMENTO',
        enabledAt: now,
        disabledAt: null,
      },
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
      activationStatus: 'AGUARDANDO_PAGAMENTO',
      enabledAt: now,
      disabledAt: null,
    },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_CRM_BASE_LICENSE',
    entityType: 'ContractItem',
    entityId: created.id,
    after: { consumerAccountId, productCode: CRM_ACCOUNT_SERVICE_CODE, status: 'LIGADO' },
  });
}
