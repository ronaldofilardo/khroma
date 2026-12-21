import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveLeadNotifications } from '@/modules/leads/server/lead-notification-hooks';

export interface ConvertLeadOnAccountCreationInput {
  readonly leadId: string;
  readonly consumerAccountId: string;
  readonly consumerAccountName: string;
  readonly maskedDocument: string | null;
  readonly hasInitialProduct: boolean;
}

/**
 * Converte um lead em conta de cliente validando posse, estado ASSIGNED
 * e atualização atômica dentro da mesma transação.
 */
export async function convertLeadOnAccountCreation(
  tx: TenantTransaction,
  session: Session,
  input: ConvertLeadOnAccountCreationInput,
): Promise<void> {
  const lead = await tx.lead.findUnique({
    where: { id: input.leadId },
    select: { id: true, status: true, assignedOrgId: true },
  });
  if (!lead) {
    throw new NotFoundError('Lead não encontrado.');
  }
  if (lead.assignedOrgId !== session.organizationId) {
    throw new ForbiddenError('Este lead não está atribuído à sua organização.');
  }
  if (lead.status !== 'ASSIGNED') {
    throw new ConflictError('Apenas leads atribuídos podem ser convertidos em conta de cliente.');
  }

  const updated = await tx.lead.updateMany({
    where: { id: lead.id, assignedOrgId: session.organizationId, status: 'ASSIGNED' },
    data: { status: 'CONVERTED' },
  });
  if (updated.count !== 1) {
    throw new ConflictError('Lead já foi alterado ou convertido.');
  }

  await tx.leadEvent.create({
    data: {
      leadId: lead.id,
      action: 'CONVERTED_TO_CONSUMER_ACCOUNT',
      actorId: session.userId,
      details: {
        consumerAccountId: input.consumerAccountId,
        consumerAccountName: input.consumerAccountName,
        document: input.maskedDocument,
        hasInitialProduct: input.hasInitialProduct,
      },
    },
  });

  await resolveLeadNotifications(tx, {
    leadId: lead.id,
    assignedOrgId: lead.assignedOrgId,
    actorId: session.userId,
  });
}
