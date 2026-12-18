import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { resolveIntegratorOperationalStatus } from '@/modules/hierarchy/domain/integrator-status-rules';
import { findIntegratorHeaderRaw, queryIntegratorHistoryTabRaw } from './integrator-history-repository';
import { serializeHistoryPayload } from './integrator-history-serializer';
import type { IntegratorHistoryHeader, IntegratorHistoryTab } from './integrator-history-types';

export type * from './integrator-history-types';

const querySchema = z.object({
  integratorId: z.string().uuid('Identificador de integrador inválido.'),
  tab: z.enum(['auditoria', 'ativacoes', 'fechamentos', 'cobrancas', 'bloqueios', 'equipamentos']).default('auditoria'),
  page: z.coerce.number().int().min(1).default(1),
});

export async function getIntegratorHistory(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:read');
  assertSupportScope(session);

  const parsed = querySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Parâmetros inválidos para histórico.', parsed.error.flatten().fieldErrors);
  }
  const { integratorId, tab, page } = parsed.data;

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const headerRaw = await findIntegratorHeaderRaw(tx, integratorId);
    if (!headerRaw) throw new NotFoundError('Integrador não encontrado.');

    const statusSummary = resolveIntegratorOperationalStatus({
      users: headerRaw.org.users,
      inCustody: headerRaw.org.inCustody,
      isBlocked: headerRaw.isBlocked,
      settlementDay: headerRaw.org.settlementDay,
    });
    const header: IntegratorHistoryHeader = {
      id: headerRaw.org.id,
      name: headerRaw.org.name,
      managerName: headerRaw.org.manager?.name ?? null,
      inCustody: headerRaw.org.inCustody,
      settlementDay: headerRaw.org.settlementDay,
      operationalStatus: statusSummary.status,
      isBlocked: statusSummary.isBlocked,
      counts: headerRaw.counts,
    };

    const payload = await queryIntegratorHistoryTabRaw(tx, integratorId, tab as IntegratorHistoryTab, page);
    const totalPages = Math.max(1, Math.ceil(payload.total / payload.pageSize));
    const serialized = serializeHistoryPayload(payload);

    return { header, tab, page, totalPages, total: payload.total, ...serialized };
  });
}
