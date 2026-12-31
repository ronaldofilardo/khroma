import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { queryGestorHealthPage } from './gestor-health-paged-repository';

const loadDsMock = vi.hoisted(() => vi.fn());
const loadSlicesMock = vi.hoisted(() => vi.fn());
const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { count: vi.fn(), findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('./gestor-health-repository', () => ({
  loadGestorHealthDataset: loadDsMock,
  loadIntegratorsHealthSlices: loadSlicesMock,
}));

const GESTOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'mgr-1',
  role: 'GESTOR', scope: 'GESTOR', email: 'g@khroma.com', expiresAt: new Date(),
};

const EMPTY_SLICES = {
  charges: [], asaasAccounts: [], closings: [], openDisputes: [], consumers: [], activeAccessBlocks: [],
};

describe('queryGestorHealthPage', () => {
  it('bloqueia INTEGRADOR', async () => {
    await expect(
      queryGestorHealthPage({ ...GESTOR, role: 'INTEGRADOR', scope: 'INTEGRADOR' }, { tab: 'integradores' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('pagina integradores sem filtro (com e sem resultados)', async () => {
    mockTx.organization.count.mockResolvedValueOnce(1);
    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'i-1', name: 'Int 1', paymentFlow: 'DIRETO', usesAsaas: true }]);
    loadSlicesMock.mockResolvedValueOnce({ ...EMPTY_SLICES, activeAccessBlocks: [{ organizationId: 'i-1', reason: 'Atraso' }] });
    const first = await queryGestorHealthPage(GESTOR, { tab: 'integradores' });
    expect(first.totalCount).toBe(1);
    expect(first.integrators[0]?.hasActiveAccessBlock).toBe(true);

    mockTx.organization.count.mockResolvedValueOnce(0);
    mockTx.organization.findMany.mockResolvedValueOnce([]);
    loadSlicesMock.mockResolvedValueOnce(EMPTY_SLICES);
    expect(
      (await queryGestorHealthPage({ ...GESTOR, role: 'SUPORTE', scope: 'SUPORTE' }, { tab: 'integradores', integradorId: 'i-1' })).integrators,
    ).toEqual([]);
  });

  it('pagina integradores com filtro e clientes usando dataset completo', async () => {
    const emptyDs = { integrators: [], ...EMPTY_SLICES, unassignedLeadsCount: 0 };
    loadDsMock.mockResolvedValueOnce(emptyDs).mockResolvedValueOnce(emptyDs);

    expect((await queryGestorHealthPage(GESTOR, { tab: 'integradores', filtro: 'bloqueado', page: 2, pageSize: 10 })).consumers).toEqual([]);
    expect((await queryGestorHealthPage(GESTOR, { tab: 'clientes', filtro: 'PENDENTE', faixa: '1-15' })).integrators).toEqual([]);
  });
});
