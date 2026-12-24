import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listIntegratorChanges } from './integrator-changes-read';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findMany: vi.fn() },
    auditLog: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

const BASE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('listIntegratorChanges', () => {
  it('lista mudanças para SUPORTE e INTEGRADOR com rótulos traduzidos', async () => {
    mockTx.auditLog.findMany.mockResolvedValueOnce([
      { id: 'l-1', createdAt: new Date('2026-12-01'), organizationId: 'i-1', action: 'ENABLE_CONTRACT_ASSET', entityType: 'ContractItem' },
      { id: 'l-2', createdAt: new Date('2026-12-01'), organizationId: null, action: 'CUSTOM_ACTION', entityType: 'ContractItem' },
    ]);
    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'i-1', name: 'Int 1' }]);

    const rows = await listIntegratorChanges(BASE, 'i-1', 500);
    expect(rows[0]?.actionLabel).toBe('Licença habilitada');
    expect(rows[1]?.organizationName).toBe('Integrador');

    mockTx.auditLog.findMany.mockResolvedValueOnce([]);
    expect(await listIntegratorChanges({ ...BASE, role: 'INTEGRADOR', scope: 'INTEGRADOR' })).toEqual([]);
  });

  it('valida carteira do GESTOR (vazia, fora da carteira e válida)', async () => {
    const gestor: Session = { ...BASE, role: 'GESTOR', scope: 'GESTOR', organizationId: 'mgr-1' };
    mockTx.organization.findMany.mockResolvedValueOnce([]);
    expect(await listIntegratorChanges(gestor)).toEqual([]);

    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'i-1' }]);
    await expect(listIntegratorChanges(gestor, 'i-other')).rejects.toMatchObject({ code: 'FORBIDDEN' });

    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'i-1' }]);
    mockTx.auditLog.findMany.mockResolvedValueOnce([]);
    expect(await listIntegratorChanges(gestor, 'i-1')).toEqual([]);
  });
});
