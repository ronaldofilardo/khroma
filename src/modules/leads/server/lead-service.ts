import { prisma } from '@/lib/prisma';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError, ForbiddenError } from '@/server/errors';
import {
  extractDddFromPhone,
  isDuplicateLead,
  normalizePhoneE164,
  resolveLeadRouting,
} from '@/modules/leads/domain/lead-rules';
import {
  assignLeadInputSchema,
  delegateLeadInputSchema,
  ingestLeadInputSchema,
  updateLeadStatusInputSchema,
  upsertDddRouteInputSchema,
} from '@/modules/leads/types';

/**
 * Ingestão segura de lead público (vindo da Landing Page externa).
 * Não exige sessão de usuário autenticado, mas valida schema e faz rate limiting / duplicidade.
 */
export async function ingestLead(rawInput: unknown, ip?: string) {
  const input = ingestLeadInputSchema.parse(rawInput);
  const normalizedPhone = normalizePhoneE164(input.phone);
  const ddd = extractDddFromPhone(normalizedPhone);

  const now = new Date();

  // Verifica duplicidade recente (mesmo telefone ou e-mail nas últimas 24h)
  const recentLeads = await prisma.lead.findMany({
    where: {
      OR: [{ phone: normalizedPhone }, { email: input.email }],
    },
    orderBy: { createdAt: 'desc' },
    take: 1,
  });

  const firstRecent = recentLeads[0];
  const isDuplicate =
    firstRecent !== undefined && isDuplicateLead(firstRecent.createdAt, now, 24);

  if (isDuplicate) {
    const duplicateLead = await prisma.lead.create({
      data: {
        origin: input.origin,
        name: input.name,
        email: input.email,
        phone: normalizedPhone,
        ddd,
        message: input.message,
        status: 'DUPLICATE',
        events: {
          create: {
            action: 'INGESTED_AS_DUPLICATE',
            details: { ip: ip ?? null, originalLeadId: firstRecent?.id ?? null },
          },
        },
      },
    });

    return {
      leadId: duplicateLead.id,
      status: duplicateLead.status,
      ddd: duplicateLead.ddd,
    };
  }

  // Roteamento inteligente por DDD
  const activeRoutes = await prisma.dddRoute.findMany({
    where: { active: true },
    select: { ddd: true, responsibleOrgId: true, active: true },
  });

  const routing = resolveLeadRouting(ddd, activeRoutes);

  const lead = await prisma.lead.create({
    data: {
      origin: input.origin,
      name: input.name,
      email: input.email,
      phone: normalizedPhone,
      ddd,
      message: input.message,
      status: routing.status,
      assignedOrgId: routing.assignedOrgId,
      assignedAt: routing.status === 'ASSIGNED' ? now : null,
      events: {
        create: {
          action: routing.status === 'ASSIGNED' ? 'ROUTED_AUTOMATICALLY' : 'UNROUTED_NO_PARTNER',
          details: { ip: ip ?? null, ddd, assignedOrgId: routing.assignedOrgId },
        },
      },
    },
  });

  return {
    leadId: lead.id,
    status: lead.status,
    ddd: lead.ddd,
  };
}

/**
 * Lista leads com filtro de escopo estrito:
 * - SUPORTE vê todos os leads.
 * - Parceiros (GESTOR / INTEGRADOR) veem apenas leads atribuídos à sua organização.
 */
export async function listLeads(session: Session) {
  assertAuthorized(session, 'lead:read');

  return executeTenantTransaction(session, 'lead:read', async (tx) => {
    if (session.role === 'SUPORTE') {
      return tx.lead.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          events: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });
    }

    if (session.role === 'GESTOR') {
      const integrators = await tx.organization.findMany({
        where: {
          managerId: session.organizationId,
          deletedAt: null,
        },
        select: { id: true },
      });
      const allowedOrgIds = [session.organizationId, ...integrators.map((integrator) => integrator.id)];

      return tx.lead.findMany({
        where: {
          assignedOrgId: { in: allowedOrgIds },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          events: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });
    }

    return tx.lead.findMany({
      where: {
        assignedOrgId: session.organizationId,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        events: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
  });
}

/**
 * Atribui ou reatribui manualmente um lead a uma organização parceira (exclusivo SUPORTE).
 */
export async function assignLead(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:assign');
  const input = assignLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:assign', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    const partner = await tx.organization.findUnique({
      where: { id: input.assignedOrgId },
      select: { id: true, name: true, kind: true },
    });
    if (!partner || partner.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização de destino inválida ou não é parceira.');
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
      data: {
        status: 'ASSIGNED',
        assignedOrgId: partner.id,
        assignedAt: new Date(),
        events: {
          create: {
            action: 'MANUALLY_ASSIGNED',
            actorId: session.userId,
            details: {
              previousAssignedOrgId: lead.assignedOrgId,
              newAssignedOrgId: partner.id,
              partnerName: partner.name,
              reason: input.reason ?? null,
            },
          },
        },
      },
    });

    return { leadId: updated.id, assignedOrgId: updated.assignedOrgId };
  });
}

/**
 * Lista os integradores vinculados à carteira do gestor logado.
 */
export async function listGestorIntegrators(session: Session) {
  assertAuthorized(session, 'lead:read');

  return executeTenantTransaction(session, 'lead:read', async (tx) => {
    return tx.organization.findMany({
      where: {
        managerId: session.organizationId,
        kind: 'PARCEIRA',
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        isDistributor: true,
      },
      orderBy: { name: 'asc' },
    });
  });
}

/**
 * Vincula / delega um lead para um integrador da carteira do gestor.
 */
export async function delegateLeadToIntegrator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:delegate');
  const input = delegateLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:delegate', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, name: true, kind: true, managerId: true, deletedAt: true },
    });
    if (!integrator || integrator.deletedAt || integrator.kind !== 'PARCEIRA') {
      throw new ValidationError('Integrador de destino não encontrado, inativo ou inválido.');
    }

    // Se não for SUPORTE, valida se o gestor é o responsável direto pelo integrador
    // e se o lead está atribuído à carteira do gestor
    if (session.role !== 'SUPORTE') {
      if (integrator.managerId !== session.organizationId) {
        throw new ForbiddenError('O integrador selecionado não pertence à sua carteira.');
      }

      const isDirectlyWithGestor = lead.assignedOrgId === session.organizationId;
      let isWithSubordinate = false;
      if (!isDirectlyWithGestor && lead.assignedOrgId) {
        const currentOrg = await tx.organization.findUnique({
          where: { id: lead.assignedOrgId },
          select: { managerId: true },
        });
        isWithSubordinate = currentOrg?.managerId === session.organizationId;
      }

      if (!isDirectlyWithGestor && !isWithSubordinate) {
        throw new ForbiddenError('Acesso não autorizado para delegar este lead.');
      }
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
      data: {
        assignedOrgId: integrator.id,
        assignedAt: new Date(),
        status: lead.status === 'NEW' || lead.status === 'UNROUTED' ? 'ASSIGNED' : lead.status,
        events: {
          create: {
            action: 'DELEGATED_TO_INTEGRATOR',
            actorId: session.userId,
            details: {
              previousAssignedOrgId: lead.assignedOrgId,
              newAssignedOrgId: integrator.id,
              integratorName: integrator.name,
              notes: input.notes ?? null,
            },
          },
        },
      },
    });

    return {
      leadId: updated.id,
      assignedOrgId: updated.assignedOrgId,
      integratorName: integrator.name,
    };
  });
}

/**
 * Atualiza o status do lead (marcar como CONVERTED ou DISCARDED).
 */
export async function updateLeadStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:convert');
  const input = updateLeadStatusInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:convert', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    // Se não for SUPORTE, valida se o lead está atribuído à organização do usuário
    if (session.role !== 'SUPORTE' && lead.assignedOrgId !== session.organizationId) {
      throw new ValidationError('Acesso não autorizado a este lead.');
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
      data: {
        status: input.status,
        events: {
          create: {
            action: `STATUS_CHANGED_TO_${input.status}`,
            actorId: session.userId,
            details: { details: input.details ?? null },
          },
        },
      },
    });

    return { leadId: updated.id, status: updated.status };
  });
}

/**
 * Lista rotas de DDD cadastradas.
 */
export async function listDddRoutes(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.dddRoute.findMany({
      orderBy: { ddd: 'asc' },
    });
  });
}

/**
 * Cria ou atualiza rota de DDD (exclusivo SUPORTE).
 */
export async function upsertDddRoute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'route:manage');
  const input = upsertDddRouteInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'route:manage', async (tx) => {
    const partner = await tx.organization.findUnique({
      where: { id: input.responsibleOrgId },
      select: { id: true, name: true, kind: true },
    });
    if (!partner || partner.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização indicada não existe ou não é parceira.');
    }

    const route = await tx.dddRoute.upsert({
      where: { ddd: input.ddd },
      create: {
        ddd: input.ddd,
        regionName: input.regionName,
        responsibleType: input.responsibleType,
        responsibleOrgId: input.responsibleOrgId,
        active: input.active,
      },
      update: {
        regionName: input.regionName,
        responsibleType: input.responsibleType,
        responsibleOrgId: input.responsibleOrgId,
        active: input.active,
      },
    });

    return route;
  });
}
