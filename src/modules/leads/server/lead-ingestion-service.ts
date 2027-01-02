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
 * Ingestão segura de lead externo (vindo da Landing Page).
 * Autenticação por segredo compartilhado e rate limiting ocorrem na rota HTTP.
 * Duplicados na janela de 24h retornam o lead existente sem gravar nova linha.
 */
export async function ingestLead(rawInput: unknown, ip?: string) {
  const input = ingestLeadInputSchema.parse(rawInput);
  const normalizedPhone = normalizePhoneE164(input.phone);
  const ddd = extractDddFromPhone(normalizedPhone);
  const now = new Date();

  return executeSystemTransaction(async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      const lockKeys = [...new Set([normalizedPhone, input.email.toLowerCase()])].sort();
      for (const key of lockKeys) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('lead-ingest:' || ${key}))`;
      }
    }
    const recentLeads = await tx.lead.findMany({
      where: { OR: [{ phone: normalizedPhone }, { email: input.email }] },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });
    const firstRecent = recentLeads[0];
    const isDuplicate =
      firstRecent !== undefined && isDuplicateLead(firstRecent.createdAt, now, 24);

    if (isDuplicate) {
      return {
        leadId: firstRecent.id,
        status: 'DUPLICATE' as const,
        ddd: firstRecent.ddd ?? ddd,
      };
    }

    const activeRoutes = await tx.dddRoute.findMany({
      where: { active: true },
      select: { ddd: true, responsibleOrgId: true, responsibleType: true, active: true },
    });
    const routing = resolveLeadRouting(ddd, activeRoutes);
    const matchedRoute = activeRoutes.find(
      (route) => route.ddd === ddd && route.responsibleOrgId === routing.assignedOrgId,
    );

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
      leadId: lead.id,
      leadName: lead.name,
      ddd: lead.ddd,
      status: lead.status,
      assignedOrgId: lead.assignedOrgId,
      responsibleType: matchedRoute?.responsibleType ?? null,
    });
    return { leadId: lead.id, status: lead.status, ddd: lead.ddd };
  });
}
