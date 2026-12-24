import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({ buildCte: vi.fn(() => 'CTE') }));
vi.mock('./stock-tracking-cte-repository', () => ({ buildTrackingBaseCte: mocks.buildCte }));

import { queryStockTrackingPageIds } from './stock-tracking-list-repository';

describe('queryStockTrackingPageIds', () => {
  const tx = { $queryRaw: vi.fn() } as unknown as TenantTransaction;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('monta todos os filtros opcionais e retorna ids + totalCount', async () => {
    vi.mocked(tx.$queryRaw).mockResolvedValueOnce([{ id: 'id-1', total_count: 15 }]);
    const res = await queryStockTrackingPageIds(tx, {
      bucket: 'LICENSE_OVERDUE',
      stage: 'ACTIVE_AT_CLIENT',
      kitRole: 'KIT_PARENT',
      comodatoState: 'OVERDUE',
      licenseState: 'OVERDUE',
      productId: '11111111-1111-4111-8111-111111111111',
      distributorId: '22222222-2222-4222-8222-222222222222',
      integratorId: '33333333-3333-4333-8333-333333333333',
      batchCode: 'L-1',
      search: 'SN-1',
      inventoryStatus: 'INSTALADO',
      activationStatus: 'ATIVO',
      locationPrecision: 'EXACT',
      page: 2,
      pageSize: 10,
    } as never);

    expect(res).toEqual({ ids: ['id-1'], totalCount: 15 });
    expect(mocks.buildCte).toHaveBeenCalledWith(undefined, expect.any(Object), true);
  });

  it('retorna lista vazia e totalCount 0 quando query não retorna linhas', async () => {
    vi.mocked(tx.$queryRaw).mockResolvedValueOnce([]);
    const res = await queryStockTrackingPageIds(tx, { bucket: 'ALL', page: 1, pageSize: 20 } as never);
    expect(res).toEqual({ ids: [], totalCount: 0 });
    expect(mocks.buildCte).toHaveBeenCalledWith(undefined, expect.any(Object), false);
  });
});
