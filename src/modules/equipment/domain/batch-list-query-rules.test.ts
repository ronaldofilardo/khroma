import { describe, it, expect } from 'vitest';
import { filterAndSortBatches, isBatchOpenForSerials, type QueryableBatch } from './batch-list-query-rules';

const openBatch: QueryableBatch = {
  code: 'LOT-B',
  supplierInvoiceNumber: 'NF-200',
  status: 'ABERTO',
  expectedQuantity: 5,
  receivedAt: '2026-12-01T10:00:00Z',
  supplier: { name: 'Zeta Tech' },
  product: { code: 'XT01', name: 'Totem Pro' },
  inventories: [{ status: 'EM_ESTOQUE', serialNumber: 'SN-100' }],
};

const closedBatch: QueryableBatch = {
  code: 'LOT-A',
  supplierInvoiceNumber: 'NF-100',
  status: 'CONCLUIDO',
  expectedQuantity: 2,
  receivedAt: '2026-12-05T10:00:00Z',
  supplier: { name: 'Alpha Hardware' },
  product: { code: 'XT02', name: 'Totem Mini' },
  inventories: [
    { status: 'EM_ESTOQUE', serialNumber: 'SN-200' },
    { status: 'EM_POSSE_GESTOR', serialNumber: 'SN-201' },
  ],
};

const sampleBatches: readonly QueryableBatch[] = [openBatch, closedBatch];

describe('Batch List Query Rules', () => {
  it('identifica lote aberto para entrada de seriais', () => {
    expect(isBatchOpenForSerials(openBatch)).toBe(true);
    expect(isBatchOpenForSerials(closedBatch)).toBe(false);
  });

  it('filtra lotes abertos e ordena por código ascendente', () => {
    const result = filterAndSortBatches(sampleBatches, {
      searchQuery: '',
      statusFilter: 'OPEN',
      sortColumn: 'code',
      sortDirection: 'asc',
    });
    expect(result.map((entry) => entry.code)).toEqual(['LOT-B']);
  });

  it('busca por S/N interno e ordena por data descendente', () => {
    const result = filterAndSortBatches(sampleBatches, {
      searchQuery: 'sn-201',
      statusFilter: 'ALL',
      sortColumn: 'receivedAt',
      sortDirection: 'desc',
    });
    expect(result.map((entry) => entry.code)).toEqual(['LOT-A']);
  });

  it('ordena numericamente por em campo decrescente', () => {
    const result = filterAndSortBatches(sampleBatches, {
      searchQuery: '',
      statusFilter: 'ALL',
      sortColumn: 'distributed',
      sortDirection: 'desc',
    });
    expect(result.map((entry) => entry.code)).toEqual(['LOT-A', 'LOT-B']);
  });
});
