import { prisma } from '@/lib/prisma';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import {
  extractDddFromPhone,
  isDuplicateLead,
  normalizePhoneE164,
} from '@/modules/leads/domain/lead-phone-rules';
import { resolveLeadRouting } from '@/modules/leads/domain/lead-routing-rules';
import { ingestLeadInputSchema } from '@/modules/leads/types';
import { notifyLeadIngested } from './lead-notification-hooks';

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

  return executeSystemTransaction(async (tx) => {
    const activeRoutes = await tx.dddRoute.findMany({
      where: { active: true },
      select: { ddd: true, responsibleOrgId: true, responsibleType: true, active: true },
    });

    const routing = resolveLeadRouting(ddd, activeRoutes);
    const matchedRoute = activeRoutes.find((route) => route.ddd === ddd && route.responsibleOrgId === routing.assignedOrgId);

    const lead = await tx.lead.create({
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

    await notifyLeadIngested(tx, {
      leadId: lead.id, leadName: lead.name, ddd: lead.ddd,
      status: lead.status, assignedOrgId: lead.assignedOrgId,
      responsibleType: matchedRoute?.responsibleType ?? null,
    });

    return { leadId: lead.id, status: lead.status, ddd: lead.ddd };
  });
}
