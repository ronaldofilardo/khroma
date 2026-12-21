import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { decryptField, normalizeDocument } from '@/lib/encrypt';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertAsaasEnabledForTarget, resolveIntegratorAsaasTarget } from './integrator-asaas-scope';
import { getMyAccount } from './integrator-asaas-account-client';
import { createCustomer, createPayment } from './integrator-asaas-payment-client';

export type TestChargeResult = {
  readonly chargeId: string;
  readonly invoiceUrl: string | null;
};

/**
 * Gera uma cobrança Pix teste de R$ 5,00 na própria conta Asaas do integrador.
 * Marcada via `externalReference: khroma_test:<account.id>` para nunca gerar
 * Charge nem taxa operacional.
 */
export async function createIntegratorAsaasTestCharge(
  session: Session,
  requestedOrgId?: string,
): Promise<TestChargeResult> {
  const target = await resolveIntegratorAsaasTarget(session, requestedOrgId);
  assertAsaasEnabledForTarget(target);

  const loaded = await executeTenantTransaction(session, 'billing:asaas:manage', async (tx) => {
    const account = await tx.integratorAsaasAccount.findUnique({
      where: { organizationId: target.integratorId },
    });
    const org = await tx.organization.findUnique({
      where: { id: target.integratorId },
      select: { name: true, documentEncrypted: true },
    });
    return { account, org };
  });

  if (!loaded.account || loaded.account.status !== 'CONNECTED' || !loaded.account.apiKeyEncrypted) {
    throw new ValidationError('Conecte uma chave Asaas válida antes de gerar o teste de R$ 5,00.');
  }

  const apiKey = decryptField(loaded.account.apiKeyEncrypted);
  const environment = loaded.account.environment;
  const fallbackDoc = loaded.org?.documentEncrypted
    ? normalizeDocument(decryptField(loaded.org.documentEncrypted))
    : '';
  const profile = await getMyAccount(environment, apiKey);
  const cpfCnpj = normalizeDocument(profile.cpfCnpj ?? fallbackDoc);
  if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
    throw new ValidationError('CPF/CNPJ da conta do integrador indisponível para criar o teste Pix.');
  }

  const customer = await createCustomer(environment, apiKey, {
    name: loaded.org?.name ?? target.integratorName,
    cpfCnpj,
    email: profile.email ?? null,
    externalReference: `khroma_test_customer:${loaded.account.id}`,
  });

  const dueDate = new Date().toISOString().slice(0, 10);
  const payment = await createPayment(environment, apiKey, {
    customer: customer.id,
    billingType: 'PIX',
    value: 5,
    dueDate,
    description: `Teste de conexao — ${target.integratorName}`.slice(0, 120),
    externalReference: `khroma_test:${loaded.account.id}`,
  });

  await executeTenantTransaction(session, 'billing:asaas:manage', async (tx) => {
    await tx.integratorAsaasAccount.update({
      where: { id: loaded.account!.id },
      data: { lastTestChargeId: payment.id, updatedBy: session.userId },
    });
    await recordAudit(tx, session.userId, target.integratorId, {
      action: 'CREATE_INTEGRADOR_ASAAS_TEST_CHARGE',
      entityType: 'IntegratorAsaasAccount',
      entityId: loaded.account!.id,
      after: { testChargeId: payment.id, environment },
    });
  });

  return {
    chargeId: payment.id,
    invoiceUrl: payment.invoiceUrl ?? payment.bankSlipUrl ?? null,
  };
}
