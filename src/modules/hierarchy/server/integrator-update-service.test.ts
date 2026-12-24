import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { updateIntegrator } from './integrator-update-service';

const GESTOR_ORG_ID = '11111111-1111-4111-8111-111111111111';
const INT_ORG_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_GESTOR_ID = '33333333-3333-4333-8333-333333333333';

const { activeTx } = vi.hoisted(() => ({
  activeTx: {
    organization: { findUnique: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(activeTx),
  ),
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn().mockReturnValue('corr-1') }));

function buildSession(role: 'GESTOR' | 'SUPORTE', organizationId: string): Session {
  return {
    sessionId: 'sess-1',
    userId: 'actor-1',
    organizationId,
    role,
    scope: role,
    email: 'actor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

function setupExistingOrg(managerId: string | null, inCustody: boolean) {
  activeTx.organization.findUnique.mockResolvedValue({
    id: INT_ORG_ID,
    name: 'Alfa Segurança',
    kind: 'PARCEIRA',
    deletedAt: null,
    paymentFlow: 'DIRETO',
    managerId,
    inCustody,
    settlementDay: 10,
    users: [{ id: 'usr-1', email: 'roberto@alfa.com', fullName: 'Roberto', role: 'INTEGRADOR' }],
  });
  activeTx.user.update.mockResolvedValue({ id: 'usr-1' });
  activeTx.auditLog.create.mockResolvedValue({ id: 'log-1' });
}

const BASE_PAYLOAD = {
  id: INT_ORG_ID,
  name: 'Alfa Segurança',
  fullName: 'Roberto',
  email: 'roberto@alfa.com',
  paymentFlow: 'DIRETO' as const,
  settlementDay: 10,
};

describe('updateIntegrator', () => {
  it('preserva vínculo com Gestor e inCustody=false quando GESTOR edita com managerOrganizationId nulo', async () => {
    setupExistingOrg(GESTOR_ORG_ID, false);
    activeTx.organization.update.mockResolvedValue({
      id: INT_ORG_ID, name: 'Alfa Segurança', paymentFlow: 'DIRETO',
      managerId: GESTOR_ORG_ID, inCustody: false, settlementDay: 10,
    });

    await updateIntegrator(buildSession('GESTOR', GESTOR_ORG_ID), {
      ...BASE_PAYLOAD,
      managerOrganizationId: null,
    });

    expect(activeTx.organization.update).toHaveBeenCalledWith({
      where: { id: INT_ORG_ID },
      data: expect.objectContaining({ managerId: GESTOR_ORG_ID, inCustody: false }),
    });
  });

  it('atribui gestor e limpa custódia quando SUPORTE vincula managerOrganizationId', async () => {
    setupExistingOrg(null, true);
    activeTx.organization.update.mockResolvedValue({
      id: INT_ORG_ID, name: 'Alfa Segurança', paymentFlow: 'DIRETO',
      managerId: OTHER_GESTOR_ID, inCustody: false, settlementDay: 10,
    });

    await updateIntegrator(buildSession('SUPORTE', 'sup-org-1'), {
      ...BASE_PAYLOAD,
      managerOrganizationId: OTHER_GESTOR_ID,
    });

    expect(activeTx.organization.update).toHaveBeenCalledWith({
      where: { id: INT_ORG_ID },
      data: expect.objectContaining({ managerId: OTHER_GESTOR_ID, inCustody: false }),
    });
  });

  it('marca inCustody=true quando SUPORTE remove o gestor', async () => {
    setupExistingOrg(GESTOR_ORG_ID, false);
    activeTx.organization.update.mockResolvedValue({
      id: INT_ORG_ID, name: 'Alfa Segurança', paymentFlow: 'DIRETO',
      managerId: null, inCustody: true, settlementDay: 10,
    });

    await updateIntegrator(buildSession('SUPORTE', 'sup-org-1'), {
      ...BASE_PAYLOAD,
      managerOrganizationId: null,
    });

    expect(activeTx.organization.update).toHaveBeenCalledWith({
      where: { id: INT_ORG_ID },
      data: expect.objectContaining({ managerId: null, inCustody: true }),
    });
  });
});
