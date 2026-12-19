import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { maskDocument } from '@/lib/mask';
import type { Session } from '@/server/session';
import { getDueDayValidationError } from '@/modules/contracts/domain/contracts-rules';
import { reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createConsumerAccountInputSchema } from '@/modules/contracts/consumer-account-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { createInitialConsumerAsset } from './consumer-account-initial-asset-service';
import { buildConsumerAccountData } from './consumer-account-data-builder';

export async function createConsumerAccount(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = createConsumerAccountInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para conta de cliente.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  const dueDayError = getDueDayValidationError(input.dueDay);
  if (dueDayError !== null) {
    throw new ValidationError(dueDayError, { dueDay: [dueDayError] });
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.create({
      data: buildConsumerAccountData(session.organizationId, input),
    });

    const initialItem = await createInitialConsumerAsset(tx, session, account.id, input);
    await reconcileConsumerAccountCrmService(tx, session, account.id);

    if (input.leadId) {
      await tx.lead.update({
        where: { id: input.leadId },
        data: {
          status: 'CONVERTED',
          events: {
            create: {
              action: 'CONVERTED_TO_CONSUMER_ACCOUNT',
              actorId: session.userId,
              details: {
                consumerAccountId: account.id,
                consumerAccountName: account.name,
                document: input.document ? maskDocument(input.document) : null,
                hasInitialProduct: initialItem !== null,
              },
            },
          },
        },
      });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_CONSUMER_ACCOUNT',
      entityType: 'ConsumerAccount',
      entityId: account.id,
      after: {
        name: account.name,
        kind: account.kind,
        dueDay: account.dueDay,
        document: input.document ? maskDocument(input.document) : null,
        initialItemId: initialItem?.id ?? null,
        leadId: input.leadId ?? null,
      },
    });

    return account;
  });
}
