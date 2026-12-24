import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { decryptField } from '@/lib/encrypt';
import { maskDocument, maskEmail, maskPhone } from '@/lib/mask';
import type { Session } from '@/server/session';
import { updateConsumerAccountInputSchema } from '@/modules/contracts/consumer-account-update-schema';
import { assertIntegratorScope } from './integrator-scope-guard';
import { buildConsumerAccountUpdateData } from './consumer-account-data-builder';

function safeDecrypt(stored: string | null | undefined, fallback: string | null | undefined): string | null {
  if (stored) {
    try {
      return decryptField(stored);
    } catch {
      return fallback ?? null;
    }
  }
  return fallback ?? null;
}

function buildMaskedSnapshot(record: {
  readonly name: string;
  readonly kind: string;
  readonly personType: string | null;
  readonly document: string | null;
  readonly cep: string | null;
  readonly addressNumber: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly responsibleName: string | null;
  readonly responsibleCpf: string | null;
  readonly responsibleEmail: string | null;
  readonly responsiblePhone: string | null;
  readonly responsibleRole: string | null;
}) {
  return {
    name: record.name,
    kind: record.kind,
    personType: record.personType,
    document: record.document ? maskDocument(record.document) : null,
    cep: record.cep,
    addressNumber: record.addressNumber,
    phone: record.phone ? maskPhone(record.phone) : null,
    email: record.email ? maskEmail(record.email) : null,
    responsibleName: record.responsibleName,
    responsibleCpf: record.responsibleCpf ? maskDocument(record.responsibleCpf) : null,
    responsibleEmail: record.responsibleEmail ? maskEmail(record.responsibleEmail) : null,
    responsiblePhone: record.responsiblePhone ? maskPhone(record.responsiblePhone) : null,
    responsibleRole: record.responsibleRole,
  };
}

/** Atualiza dados cadastrais do cliente final (preservando dueDay e contractTermMonths). */
export async function updateConsumerAccount(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = updateConsumerAccountInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para edição do cliente.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const current = await tx.consumerAccount.findFirst({
      where: { id: input.accountId, organizationId: session.organizationId, deletedAt: null },
    });
    if (current === null) throw new NotFoundError('Cliente não encontrado.');

    const updateData = buildConsumerAccountUpdateData(input, session.userId);
    const updated = await tx.consumerAccount.update({
      where: { id: current.id, organizationId: session.organizationId },
      data: updateData,
    });

    const asaasCustomerReset = updateData.documentHash !== current.documentHash;
    if (asaasCustomerReset) {
      await tx.integratorAsaasCustomer.deleteMany({
        where: { organizationId: session.organizationId, consumerAccountId: current.id },
      });
    }

    const beforeDoc = safeDecrypt(current.documentEncrypted, null);
    const beforeRespCpf = safeDecrypt(current.responsibleCpfEncrypted, null);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONSUMER_ACCOUNT',
      entityType: 'ConsumerAccount',
      entityId: current.id,
      before: buildMaskedSnapshot({ ...current, document: beforeDoc, responsibleCpf: beforeRespCpf }),
      after: {
        ...buildMaskedSnapshot({
          ...updated,
          document: safeDecrypt(updated.documentEncrypted, null),
          responsibleCpf: safeDecrypt(updated.responsibleCpfEncrypted, null),
        }),
        asaasCustomerReset,
      },
    });

    return updated;
  });
}
