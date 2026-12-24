import { describe, expect, it } from 'vitest';
import { parseCreateBatchFormData, parseCreateOpenBatchFormData } from './batch-schemas';

describe('batch-schemas', () => {
  it('parseCreateBatchFormData aceita lote completo com itens e campos opcionais', () => {
    const fd = new FormData();
    fd.append('code', 'LOT-001');
    fd.append('supplierId', 'sup-1');
    fd.append('supplierInvoiceNumber', 'NF-123');
    fd.append('notes', 'Obs');
    fd.append('productEntriesJson', JSON.stringify([{ productId: 'p-1', quantity: 2, serialNumbers: ['S1', 'S2'] }]));
    const parsed = parseCreateBatchFormData(fd);
    expect(parsed.code).toBe('LOT-001');
    expect(parsed.productEntries[0]?.serialNumbers).toEqual(['S1', 'S2']);
  });

  it('parseCreateBatchFormData rejeita cabeçalho inválido ou itens vazios', () => {
    const badHeader = new FormData();
    badHeader.append('code', 'A');
    expect(() => parseCreateBatchFormData(badHeader)).toThrow();

    const badItems = new FormData();
    badItems.append('code', 'LOT-001');
    badItems.append('supplierId', 'sup-1');
    badItems.append('productEntriesJson', JSON.stringify([]));
    expect(() => parseCreateBatchFormData(badItems)).toThrow();
  });

  it('parseCreateOpenBatchFormData aceita lote aberto e rejeita entrada inválida', () => {
    const ok = new FormData();
    ok.append('code', 'LOT-OPEN');
    ok.append('supplierId', 'sup-1');
    ok.append('productEntriesJson', JSON.stringify([{ productId: 'p-1', quantity: 3 }]));
    expect(parseCreateOpenBatchFormData(ok).productEntries[0]?.quantity).toBe(3);

    const bad = new FormData();
    bad.append('code', 'LOT-OPEN');
    bad.append('supplierId', 'sup-1');
    bad.append('productEntriesJson', JSON.stringify([{ productId: '', quantity: 0 }]));
    expect(() => parseCreateOpenBatchFormData(bad)).toThrow();

    const noHeader = new FormData();
    expect(() => parseCreateOpenBatchFormData(noHeader)).toThrow();
  });
});
