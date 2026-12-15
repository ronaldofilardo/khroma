import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope';
import { loadFaturableAccount } from './faturable';
import { emitConsumerCharge } from './consumer-charge-emission-service';
import { partitionBySplit } from './first-boleto-partition';
import {
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
} from '@/modules/contracts/server/consumer-crm-service';

const firstBoletoInputSchema = z.object({
  consumerAccountId: z.string().uuid('Conta de cliente inválida.'),
  split: z.boolean().optional(),
});

/**
 * Etapa 1 do fluxo manual da 1ª licença, agora explícita: gera o 1º boleto
 * da conta — único (kit + serviços) ou separado (equipamentos × serviços) —
 * em uma única transação. Bloqueia se a conta já possui cobrança em curso.
 */
export async function generateFirstBoleto(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = firstBoletoInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para gerar o 1º boleto.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const accountRow = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, activationSplit: true },
    });
    if (accountRow === null) throw new NotFoundError('Conta de cliente não encontrada.');

    await lockConsumerAccount(tx, accountRow.id);
    const split = input.split ?? accountRow.activationSplit;
    const activeCharges = await tx.charge.count({
      where: { consumerAccountId: accountRow.id, deletedAt: null, status: { not: 'CANCELADA' } },
    });
    if (typeof activeCharges === 'number' && activeCharges > 0) {
      throw new ConflictError('A 1ª cobrança desta conta já foi gerada.');
    }

    const now = new Date();
    await reconcileConsumerAccountCrmService(tx, session, accountRow.id, now);
    const account = await loadFaturableAccount(tx, session.organizationId, accountRow.id, now);
    const groups = partitionBySplit(account);
    if (groups.length === 0) {
      throw new ConflictError('Nenhum ativo ligado com preço vigente para faturar.');
    }

    if (input.split !== undefined && input.split !== accountRow.activationSplit) {
      await tx.consumerAccount.update({
        where: { id: accountRow.id },
        data: { activationSplit: input.split },
      });
    }

    const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const groupId = randomUUID();
    const created = [];

    for (const group of groups) {
      const charge = await emitConsumerCharge(tx, {
        session,
        account: {
          id: account.id,
          dueDay: account.dueDay,
          items: group.items,
          prices: group.prices,
          monthlyTotal: group.monthlyTotal,
        },
        period,
        sequence: 1,
        firstPaymentAt: null,
        now,
        source: 'SOLICITACAO_ATIVACAO',
        split: group.split,
      });
      created.push({ id: charge.id, split: group.split, totalAmount: charge.totalAmount });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'GENERATE_FIRST_BOLETO',
      entityType: 'ConsumerAccount',
      entityId: account.id,
      after: { split, groupId, charges: created.map((charge) => ({ id: charge.id, split: charge.split })) },
    });

    return { groupId, charges: created };
  });
}
