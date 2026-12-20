import { executeSystemTransaction, executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { decryptField } from '@/lib/encrypt';
import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { getPayment, listPaymentsPage, type AsaasPaymentRecord } from './integrator-asaas-payment-client';
import type { AsaasEnvironment } from './integrator-asaas-http';
import { applySyncedPaymentStatus } from './integrator-asaas-sync-apply';

export type SyncSummary = { readonly checked: number; readonly updated: number; readonly syncedAt: string };
const SYNC_STATUSES = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH', 'REFUNDED', 'CHARGEBACK_REQUESTED'] as const;

async function fetchRemotePayments(
  environment: AsaasEnvironment, apiKey: string, startedAt: number, budgetMs: number,
): Promise<AsaasPaymentRecord[]> {
  const remoteRows: AsaasPaymentRecord[] = [];
  for (const status of SYNC_STATUSES) {
    let offset = 0;
    while (Date.now() - startedAt < budgetMs) {
      const page = await listPaymentsPage(environment, apiKey, { offset, limit: 100, status });
      const rows = Array.isArray(page.data) ? page.data : [];
      remoteRows.push(...rows);
      if (!page.hasMore || rows.length < 100) break;
      offset += 100;
    }
  }
  return remoteRows;
}

export async function syncSingleIntegratorAsaasCharge(session: Session, chargeId: string): Promise<{ readonly outcome: string }> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  const loaded = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: chargeId, organizationId: session.organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null },
      select: { id: true, asaasChargeId: true },
    });
    const asaasAccount = await tx.integratorAsaasAccount.findUnique({ where: { organizationId: session.organizationId } });
    return { charge, asaasAccount };
  });
  if (!loaded.charge?.asaasChargeId) throw new NotFoundError('Cobrança Asaas não encontrada.');
  if (!loaded.asaasAccount?.apiKeyEncrypted || loaded.asaasAccount.status !== 'CONNECTED') {
    throw new ValidationError('Conecte sua conta Asaas antes de atualizar o status.');
  }
  const payment = await getPayment(loaded.asaasAccount.environment, decryptField(loaded.asaasAccount.apiKeyEncrypted), loaded.charge.asaasChargeId);
  const outcome = await applySyncedPaymentStatus({ organizationId: session.organizationId, chargeId: loaded.charge.id, payment, now: new Date() });
  return { outcome };
}

export async function syncIntegratorAsaasBatchForOrg(
  organizationId: string,
  options?: { readonly budgetMs?: number },
): Promise<SyncSummary> {
  const startedAt = Date.now();
  const loaded = await executeSystemTransaction(async (tx) => {
    const account = await tx.integratorAsaasAccount.findUnique({ where: { organizationId } });
    const charges = await tx.charge.findMany({
      where: { organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null, asaasChargeId: { not: null }, status: { in: ['EMITIDA', 'VENCIDA', 'PAGA'] } },
      select: { id: true, asaasChargeId: true },
    });
    return { account, charges };
  });
  const now = new Date();
  const account = loaded.account;
  if (!account || account.status !== 'CONNECTED' || !account.apiKeyEncrypted || loaded.charges.length === 0) {
    return { checked: 0, updated: 0, syncedAt: now.toISOString() };
  }
  const byRef = new Map<string, string>(loaded.charges.map((entry) => [entry.id, entry.id]));
  const byRemoteId = new Map<string, string>(
    loaded.charges.filter((entry) => entry.asaasChargeId).map((entry) => [entry.asaasChargeId!, entry.id]),
  );
  const remoteRows = await fetchRemotePayments(account.environment, decryptField(account.apiKeyEncrypted), startedAt, options?.budgetMs ?? 4000);
  let updated = 0;
  for (const payment of remoteRows) {
    const chargeId = (payment.externalReference ? byRef.get(payment.externalReference) : undefined) ?? byRemoteId.get(payment.id);
    if (!chargeId) continue;
    const outcome = await applySyncedPaymentStatus({ organizationId, chargeId, payment, now });
    if (outcome !== 'UNCHANGED') updated += 1;
  }
  await executeSystemTransaction((tx) => tx.integratorAsaasAccount.update({ where: { id: account.id }, data: { lastSyncAt: now } }));
  return { checked: loaded.charges.length, updated, syncedAt: now.toISOString() };
}

export async function syncIntegratorAsaasCharges(session: Session): Promise<SyncSummary> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  return syncIntegratorAsaasBatchForOrg(session.organizationId);
}
