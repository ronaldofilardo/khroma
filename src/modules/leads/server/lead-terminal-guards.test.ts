import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError } from '@/server/errors';

const LEAD_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const INT_ID = '33333333-3333-4333-8333-333333333333';

const mocks = vi.hoisted(() => ({
  leadFindUnique: vi.fn(),
  leadUpdate: vi.fn(),
  leadUpdateMany: vi.fn(),
  orgFindUnique: vi.fn(),
  dddRouteFindFirst: vi.fn(),
  notifyLeadDelegated: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session, _perm, cb) =>
    cb({
      lead: { findUnique: mocks.leadFindUnique, update: mocks.leadUpdate, updateMany: mocks.leadUpdateMany },
      organization: { findUnique: mocks.orgFindUnique },
      dddRoute: { findFirst: mocks.dddRouteFindFirst },
    }),
  ),
}));
vi.mock('./lead-notification-hooks', () => ({
  notifyLeadAssigned: vi.fn(),
  resolveLeadNotifications: vi.fn(),
  notifyLeadDelegated: mocks.notifyLeadDelegated,
}));

import { assignLead, updateLeadStatus } from './lead-assignment-service';
import { delegateLeadToIntegrator } from './lead-delegation-service';

const makeSession = (role: Session['role'], scope: Session['scope'], organizationId: string): Session => ({
  sessionId: 'sess-1', userId: 'u-1', email: 'u@khroma.test', role, scope, organizationId,
  expiresAt: new Date('2027-01-01T00:00:00Z'),
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('lead terminal guards & UNROUTED delegation', () => {
  it.each(['CONVERTED', 'DISCARDED', 'DUPLICATE'])('bloqueia assignLead/updateLeadStatus para status %s', async (status) => {
    mocks.leadFindUnique.mockResolvedValue({ id: LEAD_ID, status, assignedOrgId: ORG_ID });
    await expect(assignLead(makeSession('SUPORTE', 'SUPORTE', 'sup'), { leadId: LEAD_ID, assignedOrgId: INT_ID })).rejects.toThrow(ConflictError);
    await expect(updateLeadStatus(makeSession('SUPORTE', 'SUPORTE', 'sup'), { leadId: LEAD_ID, status: 'DISCARDED' })).rejects.toThrow(ConflictError);
  });

  it('permite GESTOR delegar lead UNROUTED de DDD ativo da própria carteira', async () => {
    mocks.leadFindUnique.mockResolvedValue({ id: LEAD_ID, name: 'Ana', status: 'UNROUTED', assignedOrgId: null, ddd: '11' });
    mocks.orgFindUnique.mockResolvedValue({ id: INT_ID, name: 'Int 1', kind: 'PARCEIRA', managerId: ORG_ID, deletedAt: null });
    mocks.dddRouteFindFirst.mockResolvedValue({ id: 'route-1' });
    mocks.leadUpdateMany.mockResolvedValue({ count: 1 });

    const res = await delegateLeadToIntegrator(makeSession('GESTOR', 'GESTOR', ORG_ID), { leadId: LEAD_ID, integratorOrgId: INT_ID });
    expect(res.assignedOrgId).toBe(INT_ID);
    expect(mocks.leadUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'ASSIGNED' }) }));
  });

  it('bloqueia delegação de lead já CONVERTED', async () => {
    mocks.leadFindUnique.mockResolvedValue({ id: LEAD_ID, name: 'Ana', status: 'CONVERTED', assignedOrgId: ORG_ID, ddd: '11' });
    mocks.orgFindUnique.mockResolvedValue({ id: INT_ID, name: 'Int 1', kind: 'PARCEIRA', managerId: ORG_ID, deletedAt: null });
    await expect(delegateLeadToIntegrator(makeSession('GESTOR', 'GESTOR', ORG_ID), { leadId: LEAD_ID, integratorOrgId: INT_ID })).rejects.toThrow(ConflictError);
  });
});
