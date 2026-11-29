import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { createPasswordHash } from '@/server/password';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { canCreateActor } from '@/modules/hierarchy/domain/hierarchy-actor-rules';
import { createManagerInputSchema } from '@/modules/hierarchy/types';
import {
  assertDocumentIsUnique,
  createPartnerOrganization,
} from './partner-organization-service';
import { upsertManagerDddRoutes } from './manager-ddd-route-service';

export async function createManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:create');
  if (!canCreateActor(session.role, 'GESTOR')) {
    throw new ForbiddenError('Apenas o SUPORTE pode cadastrar Gestores.');
  }

  const parsed = createManagerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Gestor.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:create', async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('E-mail já cadastrado no sistema.');
    }

    const docEncrypted = encryptField(input.document);
    const docHash = hashDocument(input.document);
    await assertDocumentIsUnique(tx, docHash);

    const organization = await createPartnerOrganization(tx, {
      name: input.name,
      kind: 'PARCEIRA',
      isDistributor: input.isDistributor,
      commissionPercent: input.commissionPercent ?? 0,
      documentEncrypted: docEncrypted,
      documentHash: docHash,
      cep: input.cep,
      street: input.street,
      addressNumber: input.addressNumber,
      phone: input.phone,
      registrationStatus: input.registrationStatus,
      registrationStatusDate: input.registrationStatusDate,
    });

    const passwordHash = await createPasswordHash(input.password);
    const user = await tx.user.create({
      data: {
        organizationId: organization.id,
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        passwordHash,
        role: 'GESTOR',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_MANAGER',
        entityType: 'Organization',
        entityId: organization.id,
        organizationId: organization.id,
        correlationId: createCorrelationId(),
        after: {
          organizationName: organization.name,
          managerEmail: user.email,
          isDistributor: organization.isDistributor,
        },
      },
    });

    if (input.assignedDdds && input.assignedDdds.trim().length > 0) {
      const region = input.regionName || input.name;
      await upsertManagerDddRoutes(tx, organization.id, region, input.assignedDdds);
    }

    return { organization, user };
  });
}
