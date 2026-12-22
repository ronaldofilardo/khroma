import { describe, it, expect } from 'vitest';
import {
  buildSupplierPurchaseOrderCsv,
  neutralizeCsvCell,
} from './purchase-order-export-rules';

describe('purchase order supplier export secrecy & CSV safety', () => {
  it('neutraliza prefixos de formula em celulas CSV (R-46)', () => {
    expect(neutralizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(neutralizeCsvCell('+100')).toBe("'+100");
    expect(neutralizeCsvCell('-50')).toBe("'-50");
    expect(neutralizeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
  });

  it('gera CSV contendo apenas codigo, data, produto e quantidade sem dados de cliente', () => {
    const csv = buildSupplierPurchaseOrderCsv({
      code: 'PO-2026-ABCDE',
      supplierName: 'Fornecedor Alfa',
      issuedAtIso: '2026-12-21T12:00:00.000Z',
      notes: 'Cliente X / Gestor Y / REQ-9999',
      lines: [
        { productCode: 'KME-0205', productName: 'Camera IP 2MP', quantity: 10 },
        { productCode: 'KME-0202', productName: 'Totem Piso 2,5 MT', quantity: 2 },
      ],
    });

    expect(csv).toContain('Pedido;Data;Codigo Produto;Produto;Quantidade');
    expect(csv).toContain('PO-2026-ABCDE;2026-12-21;KME-0205;Camera IP 2MP;10');
    expect(csv).not.toContain('Cliente X');
    expect(csv).not.toContain('Gestor Y');
    expect(csv).not.toContain('REQ-9999');
  });
});
