import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ForbiddenError } from '@/server/errors';

const txMock = {
  $queryRaw: vi.fn(),
  organization: { findUnique: vi.fn(), update: vi.fn() },
  user: { findUnique: vi.fn(), update: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { assertNoOpenIntegratorAsaasCharges } from './integrator-asaas-disable-guard';
import { updateIntegrator } from './integrator-update-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const MGR_ID = '11111111-1111-4111-8111-111111111111';

const gestorSession: Session = {
  sessionId: 's1', userId: 'u1', organizationId: MGR_ID, role: 'GESTOR', scope: 'GESTOR',
  email: 'gestor@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};
const integratorSession: Session = {
  ...gestorSession, organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const baseUpdateInput = {
  id: ORG_ID,
  name: 'Alpha Segurança',
  fullName: 'João Silva',
  email: 'joao@alpha.test',
  paymentFlow: 'VIA_INTEGRADOR' as const,
  settlementDay: 10,
};

describe('integrator-asaas-disable-guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.organization.findUnique.mockResolvedValue({
      id: ORG_ID, name: 'Alpha Segurança', kind: 'PARCEIRA', deletedAt: null,
      paymentFlow: 'DIRETO', usesAsaas: true,
      managerId: MGR_ID, inCustody: false, settlementDay: 10,
      users: [{ id: 'u2', email: 'joao@alpha.test', role: 'INTEGRADOR' }],
    });
    txMock.organization.update.mockResolvedValue({
      id: ORG_ID, name: 'Alpha Segurança', paymentFlow: 'VIA_INTEGRADOR',
      managerId: MGR_ID, inCustody: false, settlementDay: 10,
    });
  });

  it('bloqueia com ConflictError quando há cobranças INTEGRADOR_ASAAS abertas', async () => {
    txMock.$queryRaw.mockResolvedValue([{ openCount: 2 }]);
    await expect(
      assertNoOpenIntegratorAsaasCharges(txMock as unknown as TenantTransaction, gestorSession, ORG_ID),
    ).rejects.toThrow(ConflictError);
  });

  it('permite desativar quando não há cobranças INTEGRADOR_ASAAS abertas', async () => {
    txMock.$queryRaw.mockResolvedValue([{ openCount: 0 }]);
    await expect(
      assertNoOpenIntegratorAsaasCharges(txMock as unknown as TenantTransaction, gestorSession, ORG_ID),
    ).resolves.toBeUndefined();
  });

  it('bloqueia papel INTEGRADOR no guard e em updateIntegrator', async () => {
    await expect(
      assertNoOpenIntegratorAsaasCharges(txMock as unknown as TenantTransaction, integratorSession, ORG_ID),
    ).rejects.toThrow(ForbiddenError);
    await expect(updateIntegrator(integratorSession, baseUpdateInput)).rejects.toThrow(ForbiddenError);
    expect(txMock.organization.update).not.toHaveBeenCalled();
  });

  it('impede GESTOR de desmarcar DIRETO havendo cobranças abertas e permite sem abertas', async () => {
    txMock.$queryRaw.mockResolvedValueOnce([{ openCount: 1 }]).mockResolvedValueOnce([{ openCount: 0 }]);
    await expect(updateIntegrator(gestorSession, baseUpdateInput)).rejects.toThrow(ConflictError);
    expect(txMock.organization.update).not.toHaveBeenCalled();

    await updateIntegrator(gestorSession, baseUpdateInput);
    expect(txMock.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ paymentFlow: 'VIA_INTEGRADOR', usesAsaas: false }) }),
    );
  });
});
