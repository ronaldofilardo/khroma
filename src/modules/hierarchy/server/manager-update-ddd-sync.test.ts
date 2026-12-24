import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

const mocks = vi.hoisted(() => ({ parseValidDdds: vi.fn(), upsertRoutes: vi.fn() }));

vi.mock('./manager-ddd-route-service', () => ({
  parseValidDdds: mocks.parseValidDdds,
  upsertManagerDddRoutes: mocks.upsertRoutes,
}));

import {
  buildManagerAuditDiff,
  buildManagerOrgUpdateData,
  syncManagerDddsOnUpdate,
} from './manager-update-ddd-sync';

const mockDddRouteFindMany = vi.fn();
const mockDddRouteDeleteMany = vi.fn();
const mockTx = {
  dddRoute: { findMany: mockDddRouteFindMany, deleteMany: mockDddRouteDeleteMany },
} as unknown as TenantTransaction;

describe('manager-update-ddd-sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDddRouteFindMany.mockResolvedValue([{ ddd: '11' }]);
    mockDddRouteDeleteMany.mockResolvedValue({ count: 1 });
  });

  it('retorna objeto vazio quando assignedDdds é undefined', async () => {
    expect(await syncManagerDddsOnUpdate(mockTx, { orgId: 'org-1', region: 'SP' })).toEqual({});
    expect(mockTx.dddRoute.deleteMany).not.toHaveBeenCalled();
  });

  it('rejeita assignedDdds não vazio sem DDD válido antes de deletar rotas', async () => {
    mocks.parseValidDdds.mockReturnValueOnce([]);
    await expect(
      syncManagerDddsOnUpdate(mockTx, { orgId: 'org-1', region: 'SP', assignedDdds: 'abc' }),
    ).rejects.toThrow(ValidationError);
    expect(mockTx.dddRoute.deleteMany).not.toHaveBeenCalled();
  });

  it('limpa rotas com string vazia e recria quando há DDDs válidos', async () => {
    mocks.parseValidDdds.mockReturnValueOnce([]);
    expect(await syncManagerDddsOnUpdate(mockTx, { orgId: 'org-1', region: 'SP', assignedDdds: '' })).toEqual({
      previousDdds: ['11'],
      nextDdds: [],
    });
    expect(mocks.upsertRoutes).not.toHaveBeenCalled();

    mocks.parseValidDdds.mockReturnValueOnce(['21', '22']);
    expect(await syncManagerDddsOnUpdate(mockTx, { orgId: 'org-1', region: 'RJ', assignedDdds: '21,22' })).toEqual({
      previousDdds: ['11'],
      nextDdds: ['21', '22'],
    });
    expect(mocks.upsertRoutes).toHaveBeenCalledTimes(1);
  });

  it('monta diffs de auditoria e payload de atualização com campos opcionais', () => {
    const diff = buildManagerAuditDiff({
      beforeOrg: { name: 'A', isDistributor: false, commissionPercent: { toString: () => '5' } },
      afterOrg: { name: 'B', isDistributor: true, commissionPercent: { toString: () => '8' } },
      fullName: 'Maria',
      email: 'MARIA@EX.COM',
      dddDiff: { previousDdds: ['11'], nextDdds: ['21'] },
    });
    expect(diff.before.fullName).toBeNull();
    expect(diff.after.email).toBe('maria@ex.com');
    expect(diff.after.assignedDdds).toEqual(['21']);

    const data = buildManagerOrgUpdateData(
      {
        name: 'B', isDistributor: true, cep: '01001000', street: 'Rua X',
        addressNumber: '10', phone: '1199999', registrationStatus: 'ATIVA', registrationStatusDate: '2026-01-01',
      },
      7,
    );
    expect(data).toMatchObject({ commissionPercent: 7, cep: '01001000', registrationStatus: 'ATIVA' });
  });
});
