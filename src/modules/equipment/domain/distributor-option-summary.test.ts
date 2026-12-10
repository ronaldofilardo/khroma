import { describe, it, expect } from 'vitest';
import { buildEnrichedDistributorOptions } from './distributor-option-summary';

describe('Distributor Option Summary', () => {
  it('agrega pedidos pendentes e estoque em posse e ordena por pendência', () => {
    const options = buildEnrichedDistributorOptions(
      [
        { id: 'dist-a', name: 'Alpha Regional' },
        { id: 'dist-b', name: 'Beta Regional' },
      ],
      [
        { status: 'PENDENTE', quantity: 3, requesterOrg: { id: 'dist-b', isDistributor: true }, _count: { fulfillments: 1 } },
        { status: 'ATENDIDO', quantity: 5, requesterOrg: { id: 'dist-a', isDistributor: true } },
        { status: 'PENDENTE', quantity: 2, isKit: true, requesterOrg: { id: 'dist-a', isDistributor: true } },
      ],
      [
        { status: 'EM_POSSE_GESTOR', distributorOrg: { id: 'dist-a' } },
        { status: 'EM_TRANSITO_GESTOR', distributorOrg: { id: 'dist-b' } },
        { status: 'EM_ESTOQUE', distributorOrg: { id: 'dist-b' } },
      ],
    );

    expect(options).toEqual([
      { id: 'dist-b', name: 'Beta Regional', pendingOrdersCount: 1, pendingUnitsCount: 2, heldStockCount: 1 },
      { id: 'dist-a', name: 'Alpha Regional', pendingOrdersCount: 0, pendingUnitsCount: 0, heldStockCount: 1 },
    ]);
  });

  it('ordena alfabeticamente quando não há pendências', () => {
    const options = buildEnrichedDistributorOptions(
      [{ id: 'd2', name: 'Zeta' }, { id: 'd1', name: 'Acre' }],
      [],
      [],
    );
    expect(options.map((entry) => entry.name)).toEqual(['Acre', 'Zeta']);
  });
});
