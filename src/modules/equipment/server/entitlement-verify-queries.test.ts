import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { loadContractSnapshot, loadFinancialFlags } from './entitlement-verify-queries';

describe('entitlement-verify-queries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna null quando tx não possui contractItem.findFirst', async () => {
    expect(await loadContractSnapshot({} as TenantTransaction, { serialNumber: 'SN-1' })).toBeNull();
  });

  it('consulta snapshot por contractItemId ou serialNumber', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'item-1' });
    const tx = { contractItem: { findFirst } } as unknown as TenantTransaction;

    await loadContractSnapshot(tx, { contractItemId: 'item-1' });
    await loadContractSnapshot(tx, { serialNumber: 'SN-1' });

    expect(findFirst).toHaveBeenNthCalledWith(1, expect.objectContaining({ where: { deletedAt: null, id: 'item-1' } }));
    expect(findFirst).toHaveBeenNthCalledWith(2, expect.objectContaining({ where: expect.objectContaining({ OR: expect.any(Array) }) }));
  });

  it('carrega flags financeiros com tx completo e com tx vazio', async () => {
    expect(await loadFinancialFlags({} as TenantTransaction, 'org-1', 'acc-1', 'item-1')).toEqual({
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
      hasComodatoDefault: false,
      hasProcessorManualCut: false,
    });

    const tx = {
      accessBlock: { findMany: vi.fn().mockResolvedValue([{ scope: 'INTEGRADOR' }, { scope: 'CONTA' }]) },
      comodatoInstallment: { findFirst: vi.fn().mockResolvedValue({ id: 'inst-1' }) },
      $queryRaw: vi.fn().mockResolvedValue([{ is_cut: true }]),
    } as unknown as TenantTransaction;

    expect(await loadFinancialFlags(tx, 'org-1', 'acc-1', 'item-1')).toEqual({
      hasIntegratorBlock: true,
      hasConsumerBlock: true,
      hasComodatoDefault: true,
      hasProcessorManualCut: true,
    });
  });
});
