import { describe, it, expect } from 'vitest';
import { groupInventoryByBatch, groupInventoryByCustody, type GroupableInventoryEntry } from './inventory-grouping-rules';
import { sortInventoryEntries } from './inventory-sort-rules';

const entryA: GroupableInventoryEntry = {
  serialNumber: 'SN-02',
  status: 'INSTALADO',
  comodatoMonthsElapsed: 8,
  comodatoMonthsTotal: 12,
  batch: { code: 'LOT-01', supplierInvoiceNumber: 'NF-10' },
  distributorOrg: { name: 'Dist Sul' },
  assignedOrg: { name: 'Int Alpha' },
  currentConsumerAccount: { name: 'Cliente A' },
};

const entryB: GroupableInventoryEntry = {
  serialNumber: 'SN-01',
  status: 'EM_ESTOQUE',
  comodatoMonthsElapsed: 0,
  comodatoMonthsTotal: 12,
  batch: { code: 'LOT-01', supplierInvoiceNumber: 'NF-10' },
};

describe('Inventory Grouping Rules', () => {
  it('agrupa por cadeia de custódia na ordem natural', () => {
    const groups = groupInventoryByCustody([entryA, entryB]);
    expect(groups.map((group) => group.key)).toEqual(['CENTRAL', 'FIELD']);
  });

  it('agrupa por lote exibindo saldo central e em campo', () => {
    const groups = groupInventoryByBatch([entryA, entryB]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.title).toBe('LOT-01 · NF NF-10');
    expect(groups[0]?.subtitle).toBe('1 central · 1 em campo/trânsito');
  });

  it('ordena por serialNumber ascendente', () => {
    const sorted = sortInventoryEntries([entryA, entryB], 'serialNumber', 'asc');
    expect(sorted.map((entry) => entry.serialNumber)).toEqual(['SN-01', 'SN-02']);
  });
});
