import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import type { Session } from '@/server/session';

export const ASAAS_EVENT_OUTCOME_FILTERS = [
  'ALL',
  'AMOUNT_MISMATCH',
  'VERIFICATION_FAILED',
  'NOT_FOUND',
  'ERROR',
  'IGNORED',
  'PROCESSED',
] as const;

export type AsaasEventOutcomeFilter = (typeof ASAAS_EVENT_OUTCOME_FILTERS)[number];

export type AsaasEventRowDto = {
  readonly id: string;
  readonly eventId: string;
  readonly type: string;
  readonly environment: string | null;
  readonly outcome: string | null;
  readonly receivedAt: Date;
  readonly processedAt: Date | null;
};

export function normalizeOutcomeFilter(raw?: string): AsaasEventOutcomeFilter {
  if (!raw) return 'ALL';
  return (ASAAS_EVENT_OUTCOME_FILTERS as readonly string[]).includes(raw)
    ? (raw as AsaasEventOutcomeFilter)
    : 'ALL';
}

export async function listAsaasEvents(
  session: Session,
  outcomeFilter: AsaasEventOutcomeFilter = 'ALL',
): Promise<AsaasEventRowDto[]> {
  assertAuthorized(session, 'audit:read');
  assertSupportScope(session);

  return executeTenantTransaction(session, 'audit:read', async (tx) => {
    return tx.asaasEvent.findMany({
      where: outcomeFilter === 'ALL' ? undefined : { outcome: outcomeFilter },
      select: {
        id: true,
        eventId: true,
        type: true,
        environment: true,
        outcome: true,
        receivedAt: true,
        processedAt: true,
      },
      orderBy: { receivedAt: 'desc' },
      take: 100,
    });
  });
}
