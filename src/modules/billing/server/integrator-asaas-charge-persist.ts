import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { ForbiddenError, ValidationError } from '@/server/errors';
import { isIntegratorAsaasEnabled } from '@/modules/billing/domain/gestor-asaas-status-rules';
import { lockConsumerAccount } from '@/modules/contracts/server/consumer-crm-service';
import type { Session } from '@/server/session';
import {
  createOrReuseDraftCharge,
  toReusedCharge,
  type PreparedAsaasCharge,
} from './integrator-asaas-charge-draft';

export async function prepareIntegratorAsaasCharge(
  session: Session,
  input: {
    readonly consumerAccountId: string;
    readonly period: string;
    readonly now: Date;
    readonly forceNewAfterCancelId?: string;
  },
): Promise<PreparedAsaasCharge> {
  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const asaasAccount = await tx.integratorAsaasAccount.findUnique({
      where: { organizationId: session.organizationId },
    });
    const accountReady =
      asaasAccount &&
      asaasAccount.deletedAt === null &&
      asaasAccount.status === 'CONNECTED' &&
      asaasAccount.apiKeyEncrypted;
    if (!accountReady || !asaasAccount.apiKeyEncrypted) {
      throw new ValidationError('Conecte uma conta Asaas válida antes de gerar links de pagamento.');
    }
    const [org, consumer] = await Promise.all([
      tx.organization.findUnique({ where: { id: session.organizationId }, select: { name: true, managerId: true, paymentFlow: true, usesAsaas: true } }),
      tx.consumerAccount.findFirst({
        where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
        include: { items: { where: { deletedAt: null }, select: { enabledAt: true } } },
      }),
    ]);
    if (!org || !consumer) throw new ValidationError('Cliente final não encontrado.');
    if (!isIntegratorAsaasEnabled(org.paymentFlow, org.usesAsaas)) {
      throw new ForbiddenError('O uso do Asaas não está habilitado para este integrador.');
    }
    await lockConsumerAccount(tx, consumer.id);

    const existing = await tx.charge.findFirst({
      where: {
        organizationId: session.organizationId, consumerAccountId: consumer.id, period: input.period,
        channel: 'INTEGRADOR_ASAAS', status: { in: ['EMITIDA', 'VENCIDA'] }, deletedAt: null,
        ...(input.forceNewAfterCancelId ? { id: { not: input.forceNewAfterCancelId } } : {}),
      },
      include: { items: { where: { deletedAt: null }, select: { description: true } } },
    });
    if (existing?.asaasInvoiceUrl) {
      return toReusedCharge({ existing, integratorName: org.name, consumerName: consumer.name, fallbackTerm: consumer.contractTermMonths });
    }
    return createOrReuseDraftCharge(tx, {
      session, period: input.period, now: input.now, org, consumer,
      asaasAccount: { id: asaasAccount.id, environment: asaasAccount.environment, apiKeyEncrypted: asaasAccount.apiKeyEncrypted },
      existing,
    });
  });
}

export async function finalizeAsaasChargeLink(
  session: Session,
  input: { readonly chargeId: string; readonly asaasChargeId: string; readonly invoiceUrl: string; readonly action: string; readonly now: Date },
): Promise<void> {
  await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    await tx.charge.update({
      where: { id: input.chargeId, organizationId: session.organizationId },
      data: { asaasChargeId: input.asaasChargeId, asaasInvoiceUrl: input.invoiceUrl, lastSyncedAt: input.now },
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.action, entityType: 'Charge', entityId: input.chargeId,
      after: { asaasChargeId: input.asaasChargeId, channel: 'INTEGRADOR_ASAAS' },
    });
  });
}
