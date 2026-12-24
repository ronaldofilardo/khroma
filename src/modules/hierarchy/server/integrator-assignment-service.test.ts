import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { assignIntegratorToManager } from './integrator-assignment-service';

const INT_ID = '11111111-1111-4111-8111-111111111111';
const MGR_ID = '22222222-2222-4222-8222-222222222222';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findFirst: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn().mockReturnValue('corr-1') }));
vi.mock('./hierarchy-notification-hooks', () => ({
  notifyPortfolioLinkChanged: vi.fn(),
  notifyAccountStatusChanged: vi.fn(),
}));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'sup-org',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('assignIntegratorToManager', () => {
  it('bloqueia não-SUPORTE e rejeita payload inválido', async () => {
    await expect(assignIntegratorToManager({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' }, {})).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(assignIntegratorToManager(SUPORTE, { integratorOrganizationId: 'bad', managerOrganizationId: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita quando integrador não está em custódia ou destino não tem gestor ativo', async () => {
    mockTx.organization.findFirst
      .mockResolvedValueOnce({ id: INT_ID, managerId: 'other-mgr', inCustody: false })
      .mockResolvedValueOnce({ id: MGR_ID, users: [{ id: 'g-1' }] });
    await expect(assignIntegratorToManager(SUPORTE, { integratorOrganizationId: INT_ID, managerOrganizationId: MGR_ID })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('atribui integrador em custódia ao gestor, audita e notifica', async () => {
    mockTx.organization.findFirst
      .mockResolvedValueOnce({ id: INT_ID, managerId: null, inCustody: true })
      .mockResolvedValueOnce({ id: MGR_ID, users: [{ id: 'g-1' }] });

    const res = await assignIntegratorToManager(SUPORTE, { integratorOrganizationId: INT_ID, managerOrganizationId: MGR_ID, reason: 'Atribuído' });
    expect(res).toEqual({ integratorOrganizationId: INT_ID });
    expect(mockTx.organization.update).toHaveBeenCalledTimes(1);
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
