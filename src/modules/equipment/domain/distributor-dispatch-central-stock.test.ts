import { describe, expect, it } from 'vitest';
import { groupPendingDistributorRequests } from './distributor-dispatch-rules';
import { groupDistributorOrdersByProduct } from './distributor-product-group-rules';
import { buildEnrichedDistributorOptions } from './distributor-option-summary';

describe('distributor dispatch central stock & reservations', () => {
  it('prioriza seriais reservados para o proprio pedido e exclui reservas de outro pedido', () => {
    const requests = [
      {
        id: 'req-a', status: 'PENDENTE', quantity: 2, isKit: false,
        product: { id: 'prod-1' },
        requesterOrg: { id: 'dist-1', name: 'Gestor Alfa', isDistributor: true },
        _count: { fulfillments: 0 },
      },
    ];
    const inventory = [
      { id: 'inv-free', serialNumber: 'SN-FREE', status: 'EM_ESTOQUE', parentInventoryId: null, product: { id: 'prod-1' }, demandAllocation: null },
      { id: 'inv-other', serialNumber: 'SN-OTHER', status: 'EM_ESTOQUE', parentInventoryId: null, product: { id: 'prod-1' }, demandAllocation: { status: 'RESERVADA', equipmentRequestId: 'req-b' } },
      { id: 'inv-mine', serialNumber: 'SN-MINE', status: 'EM_ESTOQUE', parentInventoryId: null, product: { id: 'prod-1' }, demandAllocation: { status: 'RESERVADA', equipmentRequestId: 'req-a' } },
      { id: 'inv-gestor', serialNumber: 'SN-G', status: 'ESTOQUE_GESTOR', parentInventoryId: null, product: { id: 'prod-1' }, demandAllocation: null },
    ];

    const groups = groupPendingDistributorRequests(requests, inventory);
    const firstOrder = groups[0]!.orders[0]!;

    expect(firstOrder.availableStock.map((unit) => unit.serialNumber)).toEqual(['SN-MINE', 'SN-FREE']);
    expect(firstOrder.suggestedSerials).toEqual(['SN-MINE', 'SN-FREE']);
    expect(firstOrder.reservedForThisOrderCount).toBe(1);
    expect(firstOrder.reservedForOtherOrdersCount).toBe(1);
  });

  it('agrupa pedidos do mesmo gestor por produto (4 cam + 4 chip + 1 rot = 3 cards)', () => {
    const reqs = [
      { id: 'c1', status: 'PENDENTE', quantity: 1, product: { id: 'cam', code: 'KME-0205', name: 'Camera' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'c2', status: 'PENDENTE', quantity: 1, product: { id: 'cam', code: 'KME-0205', name: 'Camera' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'c3', status: 'PENDENTE', quantity: 1, product: { id: 'cam', code: 'KME-0205', name: 'Camera' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'c4', status: 'PENDENTE', quantity: 1, product: { id: 'cam', code: 'KME-0205', name: 'Camera' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'h1', status: 'PENDENTE', quantity: 1, product: { id: 'chip', code: 'KME-0207', name: 'Chip' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'h2', status: 'PENDENTE', quantity: 1, product: { id: 'chip', code: 'KME-0207', name: 'Chip' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'h3', status: 'PENDENTE', quantity: 1, product: { id: 'chip', code: 'KME-0207', name: 'Chip' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'h4', status: 'PENDENTE', quantity: 1, product: { id: 'chip', code: 'KME-0207', name: 'Chip' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
      { id: 'r1', status: 'PENDENTE', quantity: 1, product: { id: 'rot', code: 'KME-0206', name: 'Roteador' }, requesterOrg: { id: 'd1', name: 'G1', isDistributor: true }, _count: { fulfillments: 0 } },
    ];
    const groups = groupPendingDistributorRequests(reqs, []);
    const firstGroup = groups[0]!;
    const clusters = groupDistributorOrdersByProduct(firstGroup.orders);
    expect(clusters).toHaveLength(3);
    expect(clusters.map((cluster) => [cluster.productCode, cluster.orders.length])).toEqual([
      ['KME-0205', 4],
      ['KME-0207', 4],
      ['KME-0206', 1],
    ]);
  });

  it('contabiliza ESTOQUE_GESTOR e EM_TRANSITO_GESTOR no fallback e respeita heldStockByDistributor', () => {
    const distributors = [{ id: 'dist-1', name: 'Gestor Alfa' }];
    const fallbackResult = buildEnrichedDistributorOptions(distributors, [], [
      { status: 'ESTOQUE_GESTOR', parentInventoryId: null, distributorOrg: { id: 'dist-1' } },
      { status: 'EM_TRANSITO_GESTOR', parentInventoryId: null, distributorOrg: { id: 'dist-1' } },
      { status: 'EM_ESTOQUE', parentInventoryId: null, distributorOrg: { id: 'dist-1' } },
    ]);
    expect(fallbackResult[0]?.heldStockCount).toBe(2);

    const directResult = buildEnrichedDistributorOptions(distributors, [], [], { 'dist-1': 9 });
    expect(directResult[0]?.heldStockCount).toBe(9);
  });
});
