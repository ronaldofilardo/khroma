import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryConsolidatedServicesTx } from './consolidated-services-repository';

describe('queryConsolidatedServicesTx', () => {
  it('agrupa status de contratos e inclui servicos ativos zerados', async () => {
    const mockTx = {
      product: {
        findMany: vi.fn().mockResolvedValueOnce([
          { id: 'srv-1', code: 'KMC-0101', name: 'Licença CRM' },
          { id: 'srv-2', code: 'MON01', name: 'Monitoramento' },
          { id: 'srv-3', code: 'SRV-ZERO', name: 'Sem contratos' },
        ]),
      },
      contractItem: {
        groupBy: vi.fn().mockResolvedValueOnce([
          { productId: 'srv-1', activationStatus: 'ATIVO', _count: { _all: 10 } },
          { productId: 'srv-1', activationStatus: 'BLOQUEADO', _count: { _all: 2 } },
          { productId: 'srv-2', activationStatus: 'AGUARDANDO_PAGAMENTO', _count: { _all: 4 } },
          { productId: 'srv-2', activationStatus: 'AGUARDANDO_LOCALIZACAO', _count: { _all: 3 } },
          { productId: 'srv-2', activationStatus: 'DESATIVADO', _count: { _all: 1 } },
          { productId: null, activationStatus: 'ATIVO', _count: { _all: 99 } },
        ]),
      },
    } as unknown as TenantTransaction;

    const rows = await queryConsolidatedServicesTx(mockTx);

    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      productCode: 'KMC-0101',
      activeCount: 10,
      blockedCount: 2,
      totalCount: 12,
    });
    expect(rows[1]).toMatchObject({
      productCode: 'MON01',
      awaitingPaymentCount: 4,
      awaitingLocationCount: 3,
      deactivatedCount: 1,
      totalCount: 8,
    });
    expect(rows[2]).toMatchObject({
      productCode: 'SRV-ZERO',
      activeCount: 0,
      totalCount: 0,
    });
  });
});
