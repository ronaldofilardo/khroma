import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertDistributorGestorOrSupport } from './distributor-scope-guard';

const findUnique = vi.fn();
const mockTx = { organization: { findUnique } } as unknown as TenantTransaction;

const baseSession: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
  email: 'g@khroma.test', role: 'GESTOR', scope: 'GESTOR',
  expiresAt: new Date('2099-01-01T00:00:00Z'),
};

describe('assertDistributorGestorOrSupport', () => {
  beforeEach(() => vi.clearAllMocks());

  it('permite SUPORTE sem consultar organização', async () => {
    await expect(
      assertDistributorGestorOrSupport(mockTx, { ...baseSession, role: 'SUPORTE', scope: 'SUPORTE' }),
    ).resolves.toBeUndefined();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('permite GESTOR com isDistributor true', async () => {
    findUnique.mockResolvedValueOnce({ isDistributor: true });
    await expect(assertDistributorGestorOrSupport(mockTx, baseSession)).resolves.toBeUndefined();
  });

  it('bloqueia GESTOR sem status de distribuidor', async () => {
    findUnique.mockResolvedValueOnce({ isDistributor: false });
    await expect(assertDistributorGestorOrSupport(mockTx, baseSession)).rejects.toThrow(ForbiddenError);
  });

  it('bloqueia INTEGRADOR', async () => {
    await expect(
      assertDistributorGestorOrSupport(mockTx, { ...baseSession, role: 'INTEGRADOR', scope: 'INTEGRADOR' }),
    ).rejects.toThrow(ForbiddenError);
  });
});
