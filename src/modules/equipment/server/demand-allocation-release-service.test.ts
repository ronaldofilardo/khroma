import { describe, expect, it, vi } from 'vitest';
import { releaseDemandAllocationsForRequest } from './demand-allocation-release-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    equipmentRequest: { findUnique: vi.fn(), findMany: vi.fn() },
    demandAllocation: { findMany: vi.fn(), updateMany: vi.fn(), update: vi.fn(), create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

describe('releaseDemandAllocationsForRequest', () => {
  it('retorna zeros quando pedido não existe, não é central ou não tem alocações', async () => {
    mockTx.equipmentRequest.findUnique.mockResolvedValueOnce(null);
    expect(await releaseDemandAllocationsForRequest('r-1', 'u-1')).toEqual({ released: 0, reassigned: 0 });

    mockTx.equipmentRequest.findUnique.mockResolvedValueOnce({ id: 'r-1', productId: 'p-1', destination: 'GESTOR_DISTRIBUIDOR' });
    expect(await releaseDemandAllocationsForRequest('r-1', 'u-1')).toEqual({ released: 0, reassigned: 0 });

    mockTx.equipmentRequest.findUnique.mockResolvedValueOnce({ id: 'r-1', productId: 'p-1', destination: 'SUPORTE_CENTRAL' });
    mockTx.demandAllocation.findMany.mockResolvedValueOnce([]);
    expect(await releaseDemandAllocationsForRequest('r-1', 'u-1')).toEqual({ released: 0, reassigned: 0 });
  });

  it('cancela alocações PREVISTA sem realocar inventário', async () => {
    mockTx.equipmentRequest.findUnique.mockResolvedValueOnce({ id: 'r-1', productId: 'p-1', destination: 'SUPORTE_CENTRAL' });
    mockTx.demandAllocation.findMany.mockResolvedValueOnce([{ id: 'a-1', status: 'PREVISTA', inventoryId: null }]);
    expect(await releaseDemandAllocationsForRequest('r-1', 'u-1')).toEqual({ released: 1, reassigned: 0 });
  });

  it('realoca reservas em FIFO preenchendo prevista existente e criando nova quando necessário', async () => {
    mockTx.equipmentRequest.findUnique.mockResolvedValueOnce({ id: 'r-1', productId: 'p-1', destination: 'SUPORTE_CENTRAL' });
    mockTx.demandAllocation.findMany.mockResolvedValueOnce([
      { id: 'a-1', status: 'RESERVADA', inventoryId: 'inv-1' },
      { id: 'a-2', status: 'RESERVADA', inventoryId: 'inv-2' },
    ]);
    mockTx.equipmentRequest.findMany.mockResolvedValueOnce([
      { id: 'r-2', quantity: 2, _count: { fulfillments: 0 }, demandAllocations: [{ id: 'prev-1', status: 'PREVISTA' }] },
    ]);

    mockTx.demandAllocation.updateMany.mockResolvedValue({ count: 1 });
    const res = await releaseDemandAllocationsForRequest('r-1', 'u-1');
    expect(res).toEqual({ released: 2, reassigned: 2 });
    expect(mockTx.demandAllocation.updateMany).toHaveBeenCalledTimes(2);
    expect(mockTx.demandAllocation.create).toHaveBeenCalledTimes(1);
  });
});
