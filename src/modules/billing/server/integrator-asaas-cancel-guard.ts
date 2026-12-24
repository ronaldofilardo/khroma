import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { ConflictError } from '@/server/errors';
import type { Session } from '@/server/session';
import { decryptField } from '@/lib/encrypt';
import type { AsaasEnvironment } from './integrator-asaas-http';
import { deletePayment, getPayment, type AsaasPaymentRecord } from './integrator-asaas-payment-client';
import { applySyncedPaymentStatus, isAsaasPaidStatus } from './integrator-asaas-sync-apply';

export type RemoteCancelOutcome =
  | { readonly kind: 'CANCELLED' }
  | { readonly kind: 'ALREADY_PAID'; readonly payment: AsaasPaymentRecord }
  | { readonly kind: 'STILL_OPEN' }
  | { readonly kind: 'UNREACHABLE' };

/**
 * Tenta cancelar a cobrança remota no Asaas e classifica explicitamente o desfecho,
 * impedindo cancelamento/baixa local silenciosa quando o link remoto pode continuar ativo.
 */
export async function cancelRemoteAsaasCharge(input: {
  readonly environment: AsaasEnvironment;
  readonly apiKeyEncrypted: string;
  readonly asaasChargeId: string;
}): Promise<RemoteCancelOutcome> {
  const apiKey = decryptField(input.apiKeyEncrypted);
  try {
    await deletePayment(input.environment, apiKey, input.asaasChargeId);
    return { kind: 'CANCELLED' };
  } catch {
    try {
      const remote = await getPayment(input.environment, apiKey, input.asaasChargeId);
      if (isAsaasPaidStatus(remote.status)) {
        return { kind: 'ALREADY_PAID', payment: remote };
      }
      if (remote.deleted) return { kind: 'CANCELLED' };
      return { kind: 'STILL_OPEN' };
    } catch {
      return { kind: 'UNREACHABLE' };
    }
  }
}

/** Cancela a parcela anterior no Asaas (quando aplicável) e marca CANCELADA localmente com auditoria. */
export async function cancelChargeForRegeneration(
  session: Session,
  charge: { readonly id: string; readonly status: string; readonly asaasChargeId: string | null },
  asaasAccount: { readonly environment: AsaasEnvironment; readonly apiKeyEncrypted: string | null } | null,
): Promise<void> {
  if (charge.asaasChargeId && asaasAccount?.apiKeyEncrypted) {
    const outcome = await cancelRemoteAsaasCharge({
      environment: asaasAccount.environment,
      apiKeyEncrypted: asaasAccount.apiKeyEncrypted,
      asaasChargeId: charge.asaasChargeId,
    });
    if (outcome.kind === 'ALREADY_PAID') {
      await applySyncedPaymentStatus({ organizationId: session.organizationId, chargeId: charge.id, payment: outcome.payment, now: new Date() });
      throw new ConflictError('O cliente já pagou esta cobrança no Asaas. Atualizamos o status como paga.');
    }
    if (outcome.kind !== 'CANCELLED') {
      throw new ConflictError('Não foi possível confirmar o cancelamento da cobrança anterior no Asaas. Tente novamente.');
    }
  }
  await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId, status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'CANCELADA' },
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CANCEL_INTEGRADOR_ASAAS_CHARGE_FOR_REGEN',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'CANCELADA' },
    });
  });
}
