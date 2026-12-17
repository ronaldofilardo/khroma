import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { resolvePaymentConfiguration } from '@/modules/hierarchy/domain/hierarchy-payment-rules';
import { updateIntegratorInputSchema } from '@/modules/hierarchy/types';

export async function updateIntegrator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');

  const parsed = updateIntegratorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Integrador.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.id },
      include: { users: { where: { role: 'INTEGRADOR', deletedAt: null } } },
    });
    if (org === null) throw new NotFoundError('Integrador não encontrado.');

    const titularUser = org.users[0];
    if (titularUser && titularUser.email.toLowerCase() !== input.email.toLowerCase()) {
      const existingEmail = await tx.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (existingEmail !== null) {
        throw new ConflictError('E-mail já cadastrado para outro usuário.');
      }
    }

    const { paymentFlow, usesAsaas } = resolvePaymentConfiguration(input.paymentFlow);
    const resolvedManagerId =
      session.role === 'SUPORTE'
        ? (input.managerOrganizationId ?? null)
        : session.scope === 'GESTOR'
          ? session.organizationId
          : org.managerId;
    const resolvedInCustody = resolvedManagerId === null;

    const updatedOrg = await tx.organization.update({
      where: { id: org.id },
      data: {
        name: input.name,
        paymentFlow,
        usesAsaas,
        managerId: resolvedManagerId,
        inCustody: resolvedInCustody,
        settlementDay: input.settlementDay,
      },
    });

    if (titularUser) {
      await tx.user.update({
        where: { id: titularUser.id },
        data: {
          fullName: input.fullName,
          email: input.email.toLowerCase(),
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'UPDATE_INTEGRATOR',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        before: {
          name: org.name,
          paymentFlow: org.paymentFlow,
          managerId: org.managerId,
          inCustody: org.inCustody,
          settlementDay: org.settlementDay,
        },
        after: {
          name: updatedOrg.name,
          paymentFlow: updatedOrg.paymentFlow,
          managerId: updatedOrg.managerId,
          inCustody: updatedOrg.inCustody,
          settlementDay: updatedOrg.settlementDay,
        },
      },
    });

    return updatedOrg;
  });
}
