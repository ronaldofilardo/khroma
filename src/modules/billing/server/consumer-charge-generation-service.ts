import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { loadFaturableAccount } from '@/modules/billing/server/faturable';
import { emitConsumerCharge } from '@/modules/billing/server/consumer-charge-emission-service';
import { generateConsumerChargeInputSchema } from '@/modules/billing/types';

/** Cobrança ao consumidor com a regra dos 3 ciclos (D-33). */
export async function generateConsumerCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateConsumerChargeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cobrança.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const now = new Date();
    const account = await loadFaturableAccount(
      tx,
      session.organizationId,
      input.consumerAccountId,
      now,
      { excludePendingActivation: true },
    );

    const allCharges = await tx.charge.findMany({
      where: { consumerAccountId: account.id, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, period: true, paidAt: true, status: true },
    });
    // Canceladas e estornadas não consomem sequência, período nem servem de base para o pró-rata.
    const active = allCharges.filter(
      (charge) => charge.status !== 'CANCELADA' && charge.status !== 'ESTORNADA',
    );
    if (active.some((charge) => charge.period === input.period)) {
      throw new ConflictError(`Já existe cobrança para o período ${input.period} nesta conta.`);
    }

    return emitConsumerCharge(tx, {
      session,
      account,
      period: input.period,
      sequence: active.length + 1,
      firstPaymentAt: active.length > 0 ? (active[0]?.paidAt ?? null) : null,
      now,
      source: 'PAINEL_FINANCEIRO',
    });
  });
}
