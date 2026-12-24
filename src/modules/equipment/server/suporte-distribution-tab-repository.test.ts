import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  queryBatchCodesTx,
  queryBatchesPaginatedTx,
  queryBatchSerialsTx,
  queryDistributorHeldStockCountsTx,
  queryIncomingPoCountsByProductTx,
  queryStockFormDataTx,
  querySuporteDispatchTabTx,
} from './suporte-distribution-tab-repository';

vi.mock('@/modules/billing/server/comodato-admin-read', () => ({ queryScopedComodatoChargesTx: vi.fn().mockResolvedValue([]) }));
vi.mock('./suporte-request-read', () => ({ querySuporteDispatchRequestsTx: vi.fn().mockResolvedValue([]) }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('suporte-distribution-tab-repository', () => {
  it('consulta dados de formulário, códigos e seriais de lote', async () => {
    const tx = {
      responsibleCompany: { findMany: vi.fn().mockResolvedValueOnce([]) },
      product: { findMany: vi.fn().mockResolvedValueOnce([]) },
      organization: { findMany: vi.fn().mockResolvedValueOnce([]) },
      equipmentBatch: { findMany: vi.fn().mockResolvedValueOnce([{ code: 'LOT-1' }]) },
      equipmentInventory: { findMany: vi.fn().mockResolvedValueOnce([{ id: 'i-1' }]) },
    } as unknown as TenantTransaction;

    expect((await queryStockFormDataTx(tx)).suppliers).toEqual([]);
    expect(await queryBatchCodesTx(tx)).toEqual(['LOT-1']);
    expect(await queryBatchSerialsTx(tx, 'b-1')).toEqual([{ id: 'i-1' }]);
  });

  it('pagina lotes com contagem central e lista vazia sem groupBy', async () => {
    const tx = {
      equipmentBatch: {
        findMany: vi.fn().mockResolvedValueOnce([{ id: 'b-1', _count: { inventories: 3 } }]).mockResolvedValueOnce([]),
        count: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0),
      },
      equipmentInventory: {
        groupBy: vi.fn().mockResolvedValueOnce([{ batchId: 'b-1', status: 'EM_ESTOQUE', _count: { _all: 2 } }]),
      },
    } as unknown as TenantTransaction;

    const first = await queryBatchesPaginatedTx(tx, { page: 1, pageSize: 20 });
    expect(first.rows[0]?.centralCount).toBe(2);
    const second = await queryBatchesPaginatedTx(tx);
    expect(second.rows).toEqual([]);
  });

  it('consolida estoque distribuidor, PO em trânsito e aba de despacho', async () => {
    const tx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValueOnce([]),
        groupBy: vi.fn()
          .mockResolvedValueOnce([{ distributorOrgId: 'd-1', _count: { _all: 4 } }, { distributorOrgId: null, _count: { _all: 1 } }])
          .mockResolvedValueOnce([{ distributorOrgId: 'd-1', _count: { _all: 4 } }]),
      },
      purchaseOrderLine: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ productId: 'p-1', quantity: 5, receivedQuantity: 2 }, { productId: 'p-2', quantity: 1, receivedQuantity: 1 }])
          .mockResolvedValueOnce([]),
      },
    } as unknown as TenantTransaction;

    expect(await queryDistributorHeldStockCountsTx(tx)).toEqual({ 'd-1': 4 });
    expect(await queryIncomingPoCountsByProductTx(tx)).toEqual({ 'p-1': 3 });
    expect((await querySuporteDispatchTabTx(tx, SUPORTE)).availableStock).toEqual([]);
    expect(await queryIncomingPoCountsByProductTx({} as unknown as TenantTransaction)).toEqual({});
  });
});
