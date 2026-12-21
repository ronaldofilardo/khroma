import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { createPasswordHash } from '@/server/password';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { canCreateActor } from '@/modules/hierarchy/domain/hierarchy-actor-rules';
import { resolvePaymentConfiguration } from '@/modules/hierarchy/domain/hierarchy-payment-rules';
import { createIntegratorInputSchema } from '@/modules/hierarchy/types';
import { assertDocumentIsUnique, createPartnerOrganization } from './partner-organization-service';
import { notifyPortfolioLinkChanged } from './hierarchy-notification-hooks';

export async function createIntegrator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:create');
  if (!canCreateActor(session.role, 'INTEGRADOR')) {
    throw new ForbiddenError('Sem permissão para cadastrar Integradores.');
  }

  const parsed = createIntegratorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Integrador.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const resolvedManagerId =
    session.scope === 'GESTOR' ? session.organizationId : (input.managerOrganizationId ?? null);

  const paymentConfig = resolvePaymentConfiguration(input.paymentFlow);

  return executeTenantTransaction(session, 'organization:create', async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('E-mail já cadastrado.');
    }

    const docEncrypted = encryptField(input.document);
    const docHash = hashDocument(input.document);
    await assertDocumentIsUnique(tx, docHash);

    const organization = await createPartnerOrganization(tx, {
      name: input.name, kind: 'PARCEIRA', managerId: resolvedManagerId,
      paymentFlow: paymentConfig.paymentFlow, usesAsaas: paymentConfig.usesAsaas,
      inCustody: resolvedManagerId === null, documentEncrypted: docEncrypted, documentHash: docHash,
      cep: input.cep, street: input.street, addressNumber: input.addressNumber,
      phone: input.phone, registrationStatus: input.registrationStatus,
      registrationStatusDate: input.registrationStatusDate,
    });

    await tx.organization.update({
      where: { id: organization.id },
      data: { settlementDay: input.settlementDay },
    });

    const passwordHash = await createPasswordHash(input.password);
    const user = await tx.user.create({
      data: {
        organizationId: organization.id,
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        passwordHash,
        role: 'INTEGRADOR',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId, action: 'CREATE_INTEGRATOR', entityType: 'Organization',
        entityId: organization.id, organizationId: organization.id, correlationId: createCorrelationId(),
        after: {
          organizationName: organization.name, integratorEmail: user.email,
          paymentFlow: organization.paymentFlow, usesAsaas: organization.usesAsaas,
          managerId: organization.managerId, inCustody: organization.inCustody, settlementDay: input.settlementDay,
        },
      },
    });
    if (organization.managerId) {
      await notifyPortfolioLinkChanged(tx, {
        targetOrgId: organization.managerId, title: `Novo integrador vinculado — ${organization.name}`,
        body: 'Um novo integrador passou a integrar sua carteira.', entityId: organization.id,
        dedupeKey: `hierarchy:integrator-created:${organization.id}`, actorId: session.userId,
      });
    }
    return { organization, user };
  });
}
