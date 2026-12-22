import { describe, it, expect } from 'vitest';
import {
  buildDemandConsolidationRows,
  computeShortageQuantity,
  groupShortagesBySupplier,
} from './demand-consolidation-rules';
import { planUnitAllocationsForLine, sortDemandRequestsFifo } from './demand-allocation-rules';

describe('demand consolidation and allocation rules', () => {
  it('calcula falta descontando reservado, disponivel e a caminho com minimo zero', () => {
    expect(computeShortageQuantity(10, 3, 2)).toBe(5);
    expect(computeShortageQuantity(4, 0, 0, 4)).toBe(0);
    expect(computeShortageQuantity(6, 1, 1, 2)).toBe(2);
    expect(computeShortageQuantity(4, 3, 2)).toBe(0);
    expect(computeShortageQuantity(0, 5, 0)).toBe(0);
  });

  it('separa produtos sem fornecedor vigente ao pre-montar grupos', () => {
    const rows = buildDemandConsolidationRows([
      {
        productId: 'p-1', productCode: 'KME-0205', productName: 'Camera IP',
        supplierId: 'sup-1', supplierName: 'Fornecedor A',
        demandQuantity: 6, availableQuantity: 1, incomingQuantity: 0, managerForecastQuantity: 2,
      },
      {
        productId: 'p-2', productCode: 'KME-0202', productName: 'Totem',
        supplierId: null, supplierName: null,
        demandQuantity: 3, availableQuantity: 0, incomingQuantity: 0, managerForecastQuantity: 1,
      },
      {
        productId: 'p-3', productCode: 'KME-0206', productName: 'Roteador',
        supplierId: 'sup-1', supplierName: 'Fornecedor A',
        demandQuantity: 1, availableQuantity: 2, incomingQuantity: 0, managerForecastQuantity: 0,
      },
    ]);

    const groups = groupShortagesBySupplier(rows);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.supplierId).toBe('sup-1');
    expect(groups[0]?.lines).toHaveLength(1);
    expect(groups[1]?.supplierId).toBeNull();
    expect(groups[1]?.supplierName).toBe('Sem fornecedor vinculado');
  });

  it('ordena pedidos por prioridade manual e depois FIFO e aloca uma unidade por slot', () => {
    const sorted = sortDemandRequestsFifo([
      { requestId: 'req-new', unallocatedQuantity: 2, createdAt: new Date('2026-12-02T00:00:00Z'), priorityRank: 0 },
      { requestId: 'req-old', unallocatedQuantity: 2, createdAt: new Date('2026-12-01T00:00:00Z'), priorityRank: 0 },
      { requestId: 'req-urgent', unallocatedQuantity: 1, createdAt: new Date('2026-12-05T00:00:00Z'), priorityRank: -10 },
    ]);

    const slots = planUnitAllocationsForLine(sorted, 3);
    expect(slots.map((slot) => slot.equipmentRequestId)).toEqual([
      'req-urgent', 'req-old', 'req-old',
    ]);
  });
});
