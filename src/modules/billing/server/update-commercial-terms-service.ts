import { Decimal } from '@prisma/client/runtime/library';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { lockConsumerAccount } from '@/modules/contracts/server/consumer-crm-service';
import { hasAccountCommercialCommitment } from './commercial-terms-commitment';
import { createActiveMarginForProduct } from './integrator-margin-upsert-persist';
import {
  assertProductsSupportTerm,
  collectUniqueAccountProducts,
  parseUpdateCommercialTermsInput,
  PRODUCT_TERMS_SELECT,
} from './update-commercial-terms-validation';

/** Atualiza vencimento, prazo de comodato, margem e base antes do travamento da conta. */
export async function updateAccountCommercialTerms(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertAuthorized(session, 'margin:create');
  assertAuthorized(session, 'margin:activate');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Operação exclusiva do Integrador.');

  const input = parseUpdateCommercialTermsInput(rawInput);

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: {
        id: true, dueDay: true, dueDayLockedAt: true, contractTermMonths: true,
        marginDefault: { select: { lockedAt: true, marginPercent: true, includeProductsInMargin: true } },
      },
    });
    if (!account) throw new NotFoundError('Conta de consumidor não encontrada.');

    if (account.dueDayLockedAt || account.marginDefault?.lockedAt || (await hasAccountCommercialCommitment(tx, account.id))) {
      throw new ConflictError('As condições comerciais já estão travadas após solicitação de equipamento ou ativação.');
    }

    const now = new Date();
    const rows = await tx.contractItem.findMany({
      where: { consumerAccountId: account.id, deletedAt: null, replacedByItemId: null },
      select: { isThirdPartyHardware: true, product: { select: PRODUCT_TERMS_SELECT } },
    });
    const products = collectUniqueAccountProducts(rows);
    if (input.contractTermMonths !== account.contractTermMonths) {
      assertProductsSupportTerm(products, input.contractTermMonths, now);
    }

    const roundedMargin = Number(input.marginPercent.toFixed(2));
    await tx.consumerAccount.update({
      where: { id: account.id },
      data: { dueDay: input.dueDay, contractTermMonths: input.contractTermMonths, updatedBy: session.userId },
    });
    await tx.integratorAccountMarginDefault.upsert({
      where: { consumerAccountId: account.id },
      create: {
        organizationId: session.organizationId, consumerAccountId: account.id,
        marginPercent: new Decimal(roundedMargin.toFixed(2)), includeProductsInMargin: input.includeProductsInMargin,
        lockedAt: null, createdBy: session.userId, updatedBy: session.userId,
      },
      update: {
        marginPercent: new Decimal(roundedMargin.toFixed(2)), includeProductsInMargin: input.includeProductsInMargin,
        lockedAt: null, updatedBy: session.userId,
      },
    });
    await tx.integratorMarginConfig.updateMany({
      where: { organizationId: session.organizationId, consumerAccountId: account.id, status: 'ATIVO', deletedAt: null },
      data: { status: 'ARQUIVADO', updatedBy: session.userId },
    });
    if (roundedMargin > 0) {
      for (const product of products) {
        if (!isCrmManagedServiceCode(product.code) && (!product.isHardware || input.includeProductsInMargin)) {
          await createActiveMarginForProduct(tx, session, account.id, product, roundedMargin, now, input.contractTermMonths);
        }
      }
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_ACCOUNT_COMMERCIAL_TERMS', entityType: 'ConsumerAccount', entityId: account.id,
      before: {
        dueDay: account.dueDay, contractTermMonths: account.contractTermMonths,
        marginPercent: account.marginDefault ? Number(account.marginDefault.marginPercent.toString()) : 0,
        includeProductsInMargin: account.marginDefault?.includeProductsInMargin ?? true,
      },
      after: {
        dueDay: input.dueDay, contractTermMonths: input.contractTermMonths,
        marginPercent: roundedMargin, includeProductsInMargin: input.includeProductsInMargin,
      },
    });
    return { dueDay: input.dueDay, contractTermMonths: input.contractTermMonths, marginPercent: roundedMargin, includeProductsInMargin: input.includeProductsInMargin };
  });
}
