import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { isIntegratorAsaasEnabled } from '@/modules/billing/domain/gestor-asaas-status-rules';
import { decryptField } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { isPeriodEligibleForIntegratorAsaas, resolveAsaasPaymentDueDate } from '@/modules/billing/domain/integrator-asaas-rules';
import { createPayment, deletePayment, findPaymentsByReference, getPayment } from './integrator-asaas-payment-client';
import { buildChargeLinkResult, ensureAsaasCustomerForAccount, type ChargeLinkResult } from './integrator-asaas-charge-support';
import { finalizeAsaasChargeLink, prepareIntegratorAsaasCharge } from './integrator-asaas-charge-persist';
import { applySyncedPaymentStatus, isAsaasPaidStatus } from './integrator-asaas-sync-apply';

const generateSchema = z.object({
  consumerAccountId: z.string().uuid('Cliente inválido.'),
  period: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Competência inválida (use AAAA-MM).'),
  overrideDueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
const regenerateSchema = z.object({
  chargeId: z.string().uuid('Cobrança inválida.'),
  overrideDueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function generateIntegratorAsaasChargeLink(
  session: Session,
  rawInput: unknown,
  options?: { readonly forceNewAfterCancelId?: string; readonly auditAction?: string },
): Promise<ChargeLinkResult> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  const parsed = generateSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para gerar link.', parsed.error.flatten().fieldErrors);
  const now = new Date();
  if (!isPeriodEligibleForIntegratorAsaas(parsed.data.period, now)) {
    throw new ValidationError('Só é possível gerar cobrança para o mês corrente ou meses atrasados.');
  }
  const prep = await prepareIntegratorAsaasCharge(session, { consumerAccountId: parsed.data.consumerAccountId, period: parsed.data.period, now, forceNewAfterCancelId: options?.forceNewAfterCancelId });
  if (prep.reused) return buildChargeLinkResult(prep);

  const apiKey = decryptField(prep.apiKeyEncrypted);
  const customerId = await ensureAsaasCustomerForAccount({
    session, asaasAccountId: prep.asaasAccountId, environment: prep.environment, apiKeyEncrypted: prep.apiKeyEncrypted,
    consumerAccountId: prep.consumerAccountId, consumerName: prep.consumerName, cpfCnpj: prep.cpfCnpj, email: prep.consumerEmail, phone: prep.consumerPhone,
  });
  const existingRemote = prep.isSandbox === (prep.environment === 'SANDBOX')
    ? (await findPaymentsByReference(prep.environment, apiKey, prep.chargeId)).find((entry) => !entry.deleted)
    : undefined;
  const payment = existingRemote ?? (await createPayment(prep.environment, apiKey, {
    customer: customerId, billingType: 'UNDEFINED', value: prep.amount,
    dueDate: resolveAsaasPaymentDueDate(prep.dueDate, now, parsed.data.overrideDueDate),
    description: prep.installmentLabel, externalReference: prep.chargeId,
  }));
  const invoiceUrl = payment.invoiceUrl ?? payment.bankSlipUrl ?? '';
  if (invoiceUrl.length === 0) throw new ValidationError('O Asaas não retornou o link de pagamento desta cobrança.');
  await finalizeAsaasChargeLink(session, { chargeId: prep.chargeId, asaasChargeId: payment.id, invoiceUrl, action: options?.auditAction ?? 'GENERATE_INTEGRADOR_ASAAS_CHARGE', now });
  return buildChargeLinkResult({ ...prep, invoiceUrl, reused: false });
}

export async function regenerateIntegratorAsaasChargeLink(session: Session, rawInput: unknown): Promise<ChargeLinkResult> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  const parsed = regenerateSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para regenerar.', parsed.error.flatten().fieldErrors);
  const loaded = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const [org, charge, asaasAccount] = await Promise.all([
      tx.organization.findUnique({ where: { id: session.organizationId }, select: { paymentFlow: true, usesAsaas: true } }),
      tx.charge.findFirst({
        where: { id: parsed.data.chargeId, organizationId: session.organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null },
        select: { id: true, status: true, consumerAccountId: true, period: true, asaasChargeId: true, isSandbox: true },
      }),
      tx.integratorAsaasAccount.findUnique({ where: { organizationId: session.organizationId } }),
    ]);
    return { org, charge, asaasAccount };
  });
  if (!isIntegratorAsaasEnabled(loaded.org?.paymentFlow, loaded.org?.usesAsaas)) {
    throw new ForbiddenError('O uso do Asaas não está habilitado para este integrador.');
  }
  if (!loaded.charge) throw new NotFoundError('Parcela não encontrada.');
  if (loaded.charge.status !== 'EMITIDA' && loaded.charge.status !== 'VENCIDA') throw new ConflictError('Apenas parcelas em aberto ou vencidas podem ser regeneradas.');
  if (loaded.charge.asaasChargeId && loaded.asaasAccount?.apiKeyEncrypted) {
    const apiKey = decryptField(loaded.asaasAccount.apiKeyEncrypted);
    try { await deletePayment(loaded.asaasAccount.environment, apiKey, loaded.charge.asaasChargeId); } catch {
      const remote = await getPayment(loaded.asaasAccount.environment, apiKey, loaded.charge.asaasChargeId);
      if (isAsaasPaidStatus(remote.status)) {
        await applySyncedPaymentStatus({ organizationId: session.organizationId, chargeId: loaded.charge.id, payment: remote, now: new Date() });
        throw new ConflictError('O cliente já pagou esta cobrança no Asaas. Atualizamos o status como paga.');
      }
    }
  }
  await executeTenantTransaction(session, 'billing:manage', (tx) =>
    tx.charge.update({ where: { id: loaded.charge!.id, organizationId: session.organizationId }, data: { status: 'CANCELADA' } }),
  );
  return generateIntegratorAsaasChargeLink(
    session, { consumerAccountId: loaded.charge.consumerAccountId, period: loaded.charge.period, overrideDueDate: parsed.data.overrideDueDate },
    { forceNewAfterCancelId: loaded.charge.id, auditAction: 'REGENERATE_INTEGRADOR_ASAAS_CHARGE' },
  );
}
