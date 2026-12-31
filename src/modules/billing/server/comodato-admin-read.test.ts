import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mockTx = {
  comodatoCharge: { findMany: vi.fn() },
  organization: { findMany: vi.fn() },
  equipmentRequest: { findMany: vi.fn() },
} as unknown as TenantTransaction;

const mocks = vi.hoisted(() => ({ toRowDto: vi.fn((row: { id: string }) => ({ id: row.id })) }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('./comodato-admin-mapper', () => ({ toScopedComodatoRowDto: mocks.toRowDto }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: TenantTransaction) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { listScopedComodatoCharges, queryScopedComodatoChargesTx } from './comodato-admin-read';

const baseSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('comodato-admin-read', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mockTx.organization.findMany).mockResolvedValue([{ id: 'org-1', name: 'Int' }] as never);
    vi.mocked(mockTx.equipmentRequest.findMany).mockResolvedValue([{ id: 'req-1', requestCode: 'SOL-1' }] as never);
  });

  it('filtra comodatos por escopo SUPORTE, GESTOR e INTEGRADOR', async () => {
    vi.mocked(mockTx.comodatoCharge.findMany).mockResolvedValue([
      { id: 'c-1', organizationId: 'org-1', equipmentRequestId: 'req-1' },
    ] as never);

    expect(await listScopedComodatoCharges(baseSession)).toEqual([{ id: 'c-1' }]);
    await queryScopedComodatoChargesTx(mockTx, { ...baseSession, role: 'GESTOR', scope: 'GESTOR' });
    await queryScopedComodatoChargesTx(mockTx, { ...baseSession, role: 'INTEGRADOR', scope: 'INTEGRADOR' });

    expect(mockTx.comodatoCharge.findMany).toHaveBeenNthCalledWith(1, expect.objectContaining({ where: { deletedAt: null } }));
    expect(mockTx.organization.findMany).toHaveBeenCalledWith({
      where: { managerId: 'org-1' },
      select: { id: true, name: true },
    });
    expect(mockTx.comodatoCharge.findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ where: { organizationId: { in: ['org-1'] }, deletedAt: null } }),
    );
    expect(mockTx.comodatoCharge.findMany).toHaveBeenNthCalledWith(3, expect.objectContaining({ where: { organizationId: 'org-1', deletedAt: null } }));
  });

  it('retorna lista vazia para GESTOR sem integradores vinculados', async () => {
    vi.mocked(mockTx.organization.findMany).mockResolvedValueOnce([]);
    expect(await queryScopedComodatoChargesTx(mockTx, { ...baseSession, role: 'GESTOR', scope: 'GESTOR' })).toEqual([]);
    expect(mockTx.comodatoCharge.findMany).not.toHaveBeenCalled();
  });

  it('omite queries auxiliares quando lista está vazia', async () => {
    vi.mocked(mockTx.comodatoCharge.findMany).mockResolvedValueOnce([]);
    expect(await queryScopedComodatoChargesTx(mockTx, baseSession)).toEqual([]);
    expect(mockTx.organization.findMany).not.toHaveBeenCalled();
    expect(mockTx.equipmentRequest.findMany).not.toHaveBeenCalled();
  });
});
