import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { createPasswordHash } from '@/server/password';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { createCorrelationId } from '@/lib/logger';
import { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import {
  canCreateActor,
  canTransferPortfolio,
  getAssignmentValidationError,
  getTransferValidationError,
  managerListWhere,
  resolvePaymentConfiguration,
} from '@/modules/hierarchy/domain/hierarchy-rules';
import { getCoordinatorValidationError } from '@/modules/hierarchy/domain/coordinator-rules';
import {
  assignIntegratorInputSchema,
  createManagerInputSchema,
  createCoordinatorInputSchema,
  createIntegratorInputSchema,
  createEmployeeInputSchema,
  transferPortfolioInputSchema,
  updateManagerInputSchema,
  updateIntegratorInputSchema,
  toggleActorStatusInputSchema,
} from '@/modules/hierarchy/types';

const DUPLICATE_DOCUMENT_MESSAGE = 'CNPJ já cadastrado para outra organização.';

/** Duplicidade de CNPJ vira ConflictError antes (e sob corrida, depois) da escrita. */
async function assertDocumentIsUnique(tx: TenantTransaction, documentHash: string): Promise<void> {
  const existing = await tx.organization.findFirst({
    where: { documentHash },
    select: { id: true },
  });
  if (existing !== null) {
    throw new ConflictError(DUPLICATE_DOCUMENT_MESSAGE);
  }
}

/** Cria a organização parceira traduzindo violação única de CNPJ em ConflictError. */
async function createPartnerOrganization(
  tx: TenantTransaction,
  data: Prisma.OrganizationUncheckedCreateInput,
) {
  try {
    return await tx.organization.create({ data });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(DUPLICATE_DOCUMENT_MESSAGE);
    }
    throw error;
  }
}

function serializeOrgCommission<T extends { commissionPercent: unknown }>(
  organizationRecord: T,
): T & { commissionPercent: number } {
  return {
    ...organizationRecord,
    commissionPercent: Number(organizationRecord.commissionPercent ?? 0),
  };
}

export async function listHierarchy(session: Session) {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    if (session.role === 'SUPORTE') {
      const managers = await tx.organization.findMany({
        where: managerListWhere(),
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
          integrators: {
            where: { deletedAt: null },
            include: {
              users: {
                where: { deletedAt: null },
                select: { id: true, fullName: true, email: true, role: true, status: true },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      });

      const unassignedIntegrators = await tx.organization.findMany({
        where: {
          kind: 'PARCEIRA',
          managerId: null,
          deletedAt: null,
          users: { some: { role: 'INTEGRADOR' } },
        },
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
        },
      });

      const routes = await tx.dddRoute.findMany({
        where: { active: true },
        select: { ddd: true, regionName: true, responsibleOrgId: true },
        orderBy: { ddd: 'asc' },
      });

      const managersWithRoutes = managers.map((manager) => ({
        ...serializeOrgCommission(manager),
        integrators: manager.integrators.map((integrator) => serializeOrgCommission(integrator)),
        routes: routes.filter((route) => route.responsibleOrgId === manager.id),
      }));

      const serializedUnassigned = unassignedIntegrators.map((integrator) =>
        serializeOrgCommission(integrator),
      );

      return { managers: managersWithRoutes, unassignedIntegrators: serializedUnassigned };
    }

    if (session.role === 'GESTOR') {
      const integrators = await tx.organization.findMany({
        where: { managerId: session.organizationId, deletedAt: null },
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      const team = await tx.user.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        select: { id: true, fullName: true, email: true, role: true, status: true },
      });

      return {
        integrators: integrators.map((integrator) => serializeOrgCommission(integrator)),
        team,
      };
    }

    const team = await tx.user.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });

    return { team };
  });
}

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
      const rawDdds = input.assignedDdds.split(/[\s,;]+/);
      for (const rawDdd of rawDdds) {
        const dddDigits = rawDdd.replace(/\D/g, '');
        if (dddDigits.length === 2) {
          await tx.dddRoute.upsert({
            where: { ddd: dddDigits },
            create: {
              ddd: dddDigits,
              regionName: region,
              responsibleType: 'GESTOR',
              responsibleOrgId: organization.id,
              active: true,
            },
            update: {
              regionName: region,
              responsibleType: 'GESTOR',
              responsibleOrgId: organization.id,
              active: true,
            },
          });
        }
      }
    }

    return { organization, user };
  });
}

export async function createCoordinator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:create');
  if (!canCreateActor(session.role, 'COORDENADOR')) {
    throw new ForbiddenError('Sem permissão para cadastrar Coordenadores.');
  }

  const parsed = createCoordinatorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Coordenador.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const targetOrgId = session.role === 'GESTOR' ? session.organizationId : input.managerOrganizationId;
  if (!targetOrgId) {
    throw new ValidationError('Organização do Gestor é obrigatória.');
  }

  return executeTenantTransaction(session, 'user:create', async (tx) => {
    const targetOrg = await tx.organization.findUnique({
      where: { id: targetOrgId },
      select: {
        id: true,
        kind: true,
        managerId: true,
        deletedAt: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });

    const validationError = getCoordinatorValidationError({
      organizationExists: targetOrg !== null,
      isPartnerKind: targetOrg?.kind === 'PARCEIRA',
      isNotDeleted: targetOrg !== null && targetOrg.deletedAt === null,
      isManagerOrg: targetOrg !== null && targetOrg.managerId === null,
      hasActiveManager: targetOrg !== null && targetOrg.users.length > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const existingUser = await tx.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('E-mail já cadastrado.');
    }

    const passwordHash = await createPasswordHash(input.password);
    const user = await tx.user.create({
      data: {
        organizationId: targetOrgId,
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        passwordHash,
        role: 'COORDENADOR',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_COORDINATOR',
        entityType: 'User',
        entityId: user.id,
        organizationId: targetOrgId,
        correlationId: createCorrelationId(),
        after: { email: user.email, fullName: user.fullName, role: user.role },
      },
    });

    return { user };
  });
}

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
    session.role === 'GESTOR' ? session.organizationId : (input.managerOrganizationId ?? null);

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
      name: input.name,
      kind: 'PARCEIRA',
      managerId: resolvedManagerId,
      paymentFlow: paymentConfig.paymentFlow,
      usesAsaas: paymentConfig.usesAsaas,
      inCustody: resolvedManagerId === null,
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
        role: 'INTEGRADOR',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_INTEGRATOR',
        entityType: 'Organization',
        entityId: organization.id,
        organizationId: organization.id,
        correlationId: createCorrelationId(),
        after: {
          organizationName: organization.name,
          integratorEmail: user.email,
          paymentFlow: organization.paymentFlow,
          usesAsaas: organization.usesAsaas,
          managerId: organization.managerId,
        },
      },
    });

    return { organization, user };
  });
}

export async function createEmployee(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:create');
  if (!canCreateActor(session.role, 'FUNCIONARIO')) {
    throw new ForbiddenError('Sem permissão para cadastrar Funcionários.');
  }

  const parsed = createEmployeeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Funcionário.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const targetOrgId = session.role === 'INTEGRADOR' ? session.organizationId : input.integratorOrganizationId;
  if (!targetOrgId) {
    throw new ValidationError('Organização do Integrador é obrigatória.');
  }

  return executeTenantTransaction(session, 'user:create', async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('E-mail já cadastrado.');
    }

    const passwordHash = await createPasswordHash(input.password);
    const user = await tx.user.create({
      data: {
        organizationId: targetOrgId,
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        passwordHash,
        role: 'FUNCIONARIO',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_EMPLOYEE',
        entityType: 'User',
        entityId: user.id,
        organizationId: targetOrgId,
        correlationId: createCorrelationId(),
        after: { email: user.email, fullName: user.fullName, role: user.role },
      },
    });

    return { user };
  });
}

export async function transferPortfolio(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (!canTransferPortfolio(session.role)) {
    throw new ForbiddenError('Apenas o SUPORTE pode realizar transferência de carteira.');
  }

  const parsed = transferPortfolioInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para transferência.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const organizations = await tx.organization.findMany({
      where: {
        id: { in: [input.fromManagerOrgId, input.toManagerOrgId] },
        kind: 'PARCEIRA',
        deletedAt: null,
      },
      select: {
        id: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });
    const origin = organizations.find((org) => org.id === input.fromManagerOrgId);
    const destination = organizations.find((org) => org.id === input.toManagerOrgId);

    const validationError = getTransferValidationError({
      sameOrganization: input.fromManagerOrgId === input.toManagerOrgId,
      originExists: origin !== undefined,
      destinationExists: destination !== undefined,
      originHasActiveManager: (origin?.users.length ?? 0) > 0,
      destinationHasActiveManager: (destination?.users.length ?? 0) > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const integratorsToMove = await tx.organization.findMany({
      where: { managerId: input.fromManagerOrgId, deletedAt: null },
      select: { id: true },
    });

    const updatedCount = await tx.organization.updateMany({
      where: { managerId: input.fromManagerOrgId, deletedAt: null },
      data: { managerId: input.toManagerOrgId, inCustody: false },
    });

    await tx.user.updateMany({
      where: { organizationId: input.fromManagerOrgId, role: 'GESTOR' },
      data: { status: 'DEPARTED' },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'TRANSFER_PORTFOLIO',
        entityType: 'Organization',
        entityId: input.fromManagerOrgId,
        organizationId: session.organizationId,
        correlationId: createCorrelationId(),
        before: {
          managerId: input.fromManagerOrgId,
          integratorIds: integratorsToMove.map((org) => org.id),
          originManagerStatus: 'ACTIVE',
        },
        after: {
          managerId: input.toManagerOrgId,
          fromManagerOrgId: input.fromManagerOrgId,
          toManagerOrgId: input.toManagerOrgId,
          transferredCount: updatedCount.count,
          originManagerStatus: 'DEPARTED',
          reason: input.reason,
        },
      },
    });

    return { transferredCount: updatedCount.count };
  });
}

/**
 * Atribui integrador em custódia direta a um Gestor titular (F9).
 * Ação exclusiva do SUPORTE, auditada com before e after.
 */
export async function assignIntegratorToManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode atribuir integradores em custódia.');
  }

  const parsed = assignIntegratorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para atribuição.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const integrator = await tx.organization.findFirst({
      where: { id: input.integratorOrganizationId, kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, managerId: true, inCustody: true },
    });
    const destination = await tx.organization.findFirst({
      where: { id: input.managerOrganizationId, kind: 'PARCEIRA', deletedAt: null },
      select: {
        id: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });

    const validationError = getAssignmentValidationError({
      integratorExists: integrator !== null,
      integratorHasManager: (integrator?.managerId ?? null) !== null,
      destinationExists: destination !== null,
      destinationHasActiveManager: (destination?.users.length ?? 0) > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const before = {
      managerId: integrator?.managerId ?? null,
      inCustody: integrator?.inCustody ?? true,
    };

    await tx.organization.update({
      where: { id: input.integratorOrganizationId },
      data: { managerId: input.managerOrganizationId, inCustody: false },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'ASSIGN_INTEGRATOR_TO_MANAGER',
        entityType: 'Organization',
        entityId: input.integratorOrganizationId,
        organizationId: session.organizationId,
        correlationId: createCorrelationId(),
        before,
        after: {
          managerId: input.managerOrganizationId,
          inCustody: false,
          reason: input.reason ?? null,
        },
      },
    });

    return { integratorOrganizationId: input.integratorOrganizationId };
  });
}

export async function listAuditLogs(session: Session) {
  assertAuthorized(session, 'audit:read');

  return executeTenantTransaction(session, 'audit:read', async (tx) => {
    return tx.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

export async function listActivePartners(session: Session) {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    return tx.organization.findMany({
      where: { kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, name: true, isDistributor: true },
      orderBy: { name: 'asc' },
    });
  });
}

export async function getOrganizationHeaderInfo(
  session: Session,
): Promise<{ name: string; isDistributor: boolean } | null> {
  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    return tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { name: true, isDistributor: true },
    });
  });
}

export async function updateManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');

  const parsed = updateManagerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Gestor.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.id },
      include: { users: { where: { role: 'GESTOR', deletedAt: null } } },
    });
    if (org === null) throw new NotFoundError('Gestor não encontrado.');

    const titularUser = org.users[0];
    if (titularUser && titularUser.email.toLowerCase() !== input.email.toLowerCase()) {
      const existingEmail = await tx.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (existingEmail !== null) {
        throw new ConflictError('E-mail já cadastrado para outro usuário.');
      }
    }

    const updatedOrg = await tx.organization.update({
      where: { id: org.id },
      data: {
        name: input.name,
        isDistributor: input.isDistributor,
        commissionPercent: input.commissionPercent ?? org.commissionPercent,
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

    if (input.assignedDdds !== undefined) {
      await tx.dddRoute.deleteMany({
        where: { responsibleOrgId: org.id },
      });

      const region = input.regionName || input.name;
      const rawDdds = input.assignedDdds.split(/[\s,;]+/);
      for (const rawDdd of rawDdds) {
        const dddDigits = rawDdd.replace(/\D/g, '');
        if (dddDigits.length === 2) {
          await tx.dddRoute.upsert({
            where: { ddd: dddDigits },
            create: {
              ddd: dddDigits,
              regionName: region,
              responsibleType: 'GESTOR',
              responsibleOrgId: org.id,
              active: true,
            },
            update: {
              regionName: region,
              responsibleType: 'GESTOR',
              responsibleOrgId: org.id,
              active: true,
            },
          });
        }
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'UPDATE_MANAGER',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        before: { name: org.name, isDistributor: org.isDistributor },
        after: { name: updatedOrg.name, isDistributor: updatedOrg.isDistributor },
      },
    });

    return updatedOrg;
  });
}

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

    const updatedOrg = await tx.organization.update({
      where: { id: org.id },
      data: {
        name: input.name,
        paymentFlow,
        usesAsaas,
        managerId: input.managerOrganizationId ?? null,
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
        before: { name: org.name, paymentFlow: org.paymentFlow, managerId: org.managerId },
        after: {
          name: updatedOrg.name,
          paymentFlow: updatedOrg.paymentFlow,
          managerId: updatedOrg.managerId,
        },
      },
    });

    return updatedOrg;
  });
}

export async function toggleActorStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');

  const parsed = toggleActorStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.organizationId },
      include: { users: { where: { deletedAt: null } } },
    });
    if (org === null) throw new NotFoundError('Organização não encontrada.');

    const isCurrentlyActive = org.users.some((userRecord) => userRecord.status === 'ACTIVE');
    const newStatus = isCurrentlyActive ? 'SUSPENDED' : 'ACTIVE';

    await tx.user.updateMany({
      where: { organizationId: org.id, deletedAt: null },
      data: { status: newStatus },
    });

    if (newStatus === 'SUSPENDED') {
      const userIds = org.users.map((userRecord) => userRecord.id);
      await tx.session.updateMany({
        where: { userId: { in: userIds }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: newStatus === 'ACTIVE' ? 'ACTIVATE_ORGANIZATION' : 'INACTIVATE_ORGANIZATION',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        before: { status: isCurrentlyActive ? 'ACTIVE' : 'SUSPENDED' },
        after: { status: newStatus },
      },
    });

    return { id: org.id, status: newStatus };
  });
}

