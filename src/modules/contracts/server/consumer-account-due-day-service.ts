import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getDueDayValidationError } from '@/modules/contracts/domain/contracts-rules';
import { updateDueDayInputSchema } from '@/modules/contracts/consumer-account-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';

/** Altera o dia de vencimento: livre escolha do integrador, auditada (D-25). */
export async function updateDueDay(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = updateDueDayInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para vencimento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const dueDayError = getDueDayValidationError(input.dueDay);
  if (dueDayError !== null) {
    throw new ValidationError(dueDayError, { dueDay: [dueDayError] });
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true, dueDay: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const updated = await tx.consumerAccount.update({
      where: { id: account.id },
      data: { dueDay: input.dueDay },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONSUMER_ACCOUNT',
      entityType: 'ConsumerAccount',
      entityId: account.id,
      before: { name: account.name, dueDay: account.dueDay },
      after: { name: account.name, dueDay: updated.dueDay },
    });

    return updated;
  });
}
