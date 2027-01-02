import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  lead: { findUnique: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
  leadEvent: { create: vi.fn() },
  organization: { findUnique: vi.fn() },
  dddRoute: { findFirst: vi.fn() },
};

const mocks = vi.hoisted(() => ({ notifyDelegated: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./lead-notification-hooks', () => ({ notifyLeadDelegated: mocks.notifyDelegated }));

import { delegateLeadToIntegrator } from './lead-delegation-service';

const leadId = '11111111-1111-4111-8111-111111111111';
const integratorOrgId = '22222222-2222-4222-8222-222222222222';
const gestorSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-g', organizationId: 'org-g', email: 'g@khroma.local', role: 'GESTOR', scope: 'GESTOR',
};

describe('delegateLeadToIntegrator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.lead.findUnique.mockResolvedValue({ id: leadId, name: 'Lead A', status: 'UNROUTED', assignedOrgId: null, ddd: '11' });
    mockTx.organization.findUnique.mockResolvedValue({
      id: integratorOrgId, name: 'Int A', kind: 'PARCEIRA', managerId: 'org-g', deletedAt: null,
    });
    mockTx.dddRoute.findFirst.mockResolvedValue({ id: 'route-1' });
    mockTx.lead.updateMany.mockResolvedValue({ count: 1 });
  });

  it('lança NotFoundError e ValidationError quando lead ou integrador é inválido', async () => {
    mockTx.lead.findUnique.mockResolvedValueOnce(null);
    await expect(delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId })).rejects.toThrow(NotFoundError);

    mockTx.organization.findUnique.mockResolvedValueOnce(null);
    await expect(delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId })).rejects.toThrow(ValidationError);
  });

  it('rejeita lead terminal e integrador fora da carteira', async () => {
    mockTx.lead.findUnique.mockResolvedValueOnce({ id: leadId, status: 'CONVERTED', assignedOrgId: null, ddd: '11' });
    await expect(delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId })).rejects.toThrow(ConflictError);

    mockTx.organization.findUnique.mockResolvedValueOnce({
      id: integratorOrgId, name: 'Int X', kind: 'PARCEIRA', managerId: 'other-mgr', deletedAt: null,
    });
    await expect(delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId })).rejects.toThrow(ForbiddenError);
  });

  it('autoriza gestor por rota DDD ativa ou por integrador atual da carteira', async () => {
    const res = await delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId, notes: 'prioridade' });
    expect(res).toEqual({ leadId, assignedOrgId: integratorOrgId, integratorName: 'Int A' });
    expect(mocks.notifyDelegated).toHaveBeenCalledTimes(1);

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: leadId, name: 'Lead B', status: 'ASSIGNED', assignedOrgId: 'int-old', ddd: '11' });
    mockTx.organization.findUnique
      .mockResolvedValueOnce({ id: integratorOrgId, name: 'Int A', kind: 'PARCEIRA', managerId: 'org-g', deletedAt: null })
      .mockResolvedValueOnce({ managerId: 'org-g' });
    await delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId });
  });

  it('bloqueia gestor sem rota DDD ativa e sem vínculo com organização atual do lead', async () => {
    mockTx.dddRoute.findFirst.mockResolvedValueOnce(null);
    await expect(delegateLeadToIntegrator(gestorSession, { leadId, integratorOrgId })).rejects.toThrow(ForbiddenError);
  });
});
