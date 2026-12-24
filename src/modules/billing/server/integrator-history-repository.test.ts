import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { findIntegratorHeaderRaw, queryIntegratorHistoryTabRaw } from './integrator-history-repository';

const mockTx = {
  organization: { findFirst: vi.fn() },
  accessBlock: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  auditLog: { findMany: vi.fn(), count: vi.fn() },
  charge: { findMany: vi.fn(), count: vi.fn() },
  comodatoCharge: { findMany: vi.fn() },
  closingReport: { findMany: vi.fn(), count: vi.fn() },
  equipmentRequest: { findMany: vi.fn(), count: vi.fn() },
  equipmentMovement: { findMany: vi.fn() },
} as unknown as TenantTransaction;

describe('integrator-history-repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mockTx.auditLog.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.auditLog.count).mockResolvedValue(1);
    vi.mocked(mockTx.charge.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.charge.count).mockResolvedValue(2);
    vi.mocked(mockTx.comodatoCharge.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.closingReport.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.closingReport.count).mockResolvedValue(3);
    vi.mocked(mockTx.accessBlock.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.accessBlock.count).mockResolvedValue(4);
    vi.mocked(mockTx.equipmentRequest.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.equipmentRequest.count).mockResolvedValue(5);
    vi.mocked(mockTx.equipmentMovement.findMany).mockResolvedValue([]);
  });

  it('retorna null quando integrador não existe e consolida header quando existe', async () => {
    vi.mocked(mockTx.organization.findFirst).mockResolvedValueOnce(null);
    expect(await findIntegratorHeaderRaw(mockTx, 'int-1')).toBeNull();

    vi.mocked(mockTx.organization.findFirst).mockResolvedValueOnce({ id: 'int-1', name: 'Int' } as never);
    vi.mocked(mockTx.accessBlock.findFirst).mockResolvedValueOnce({ id: 'blk-1' } as never);
    const header = await findIntegratorHeaderRaw(mockTx, 'int-1');
    expect(header?.isBlocked).toBe(true);
    expect(header?.counts.fechamentos).toBe(3);
  });

  it('consulta abas auditoria, ativacoes e cobrancas', async () => {
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'auditoria', 1)).toMatchObject({ tab: 'auditoria', total: 1 });
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'ativacoes', 1)).toMatchObject({ tab: 'ativacoes', total: 2 });
    expect(mockTx.comodatoCharge.findMany).not.toHaveBeenCalled();
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'cobrancas', 2)).toMatchObject({ tab: 'cobrancas', total: 2 });
    expect(mockTx.comodatoCharge.findMany).toHaveBeenCalledTimes(1);
  });

  it('consulta abas fechamentos, bloqueios e equipamentos', async () => {
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'fechamentos', 1)).toMatchObject({ tab: 'fechamentos', total: 3 });
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'bloqueios', 1)).toMatchObject({ tab: 'bloqueios', total: 4 });
    expect(await queryIntegratorHistoryTabRaw(mockTx, 'int-1', 'equipamentos', 1)).toMatchObject({ tab: 'equipamentos', total: 5 });
  });
});
