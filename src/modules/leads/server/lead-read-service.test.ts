import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listLeads } from './lead-read-service';
import { listAvailableProducts } from '@/modules/contracts/server/integrator-panel-read-service';

function buildIntegratorSession(orgId = 'org-integ-1'): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    organizationId: orgId,
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrador@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(currentMockTx),
  ),
}));

describe('Meus Leads — leitura para INTEGRADOR', () => {
  it('autoriza listLeads e filtra por assignedOrgId da organização do integrador', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'lead-1', assignedOrgId: 'org-integ-1' }]);
    currentMockTx = { lead: { findMany } };

    const result = await listLeads(buildIntegratorSession('org-integ-1'));

    expect(result).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { assignedOrgId: 'org-integ-1' } }),
    );
  });

  it('autoriza listAvailableProducts para INTEGRADOR com conta:read', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'prod-1', code: 'TOT01', name: 'Totem' }]);
    currentMockTx = { product: { findMany } };

    const result = await listAvailableProducts(buildIntegratorSession('org-integ-1'));

    expect(result).toHaveLength(1);
  });
});
