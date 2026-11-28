import { describe, it, expect } from 'vitest';
import { validateBatchCreation, validateCentralDispatch } from './batch-rules';

describe('Batch Rules (Lotes de Equipamento & Despacho Central)', () => {
  it('aprova lote com preenchimento parcial de seriais (campos em branco permitidos)', () => {
    const result = validateBatchCreation({
      code: 'LOT-2026-01',
      supplierId: 'sup-1',
      productEntries: [
        {
          productId: 'prod-tot01',
          quantity: 4,
          serialNumbers: ['TOT-01', 'TOT-02', '   ', ''],
        },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it('rejeita lote com seriais preenchidos excedendo a quantidade', () => {
    const result = validateBatchCreation({
      code: 'LOT-2026-01',
      supplierId: 'sup-1',
      productEntries: [
        {
          productId: 'prod-tot01',
          quantity: 2,
          serialNumbers: ['TOT-01', 'TOT-02', 'TOT-03'],
        },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('excede a quantidade');
  });

  it('rejeita lote com serial duplicado', () => {
    const result = validateBatchCreation({
      code: 'LOT-2026-01',
      supplierId: 'sup-1',
      productEntries: [
        {
          productId: 'prod-tot01',
          quantity: 2,
          serialNumbers: ['TOT-01', 'TOT-01'],
        },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('duplicado no lote');
  });

  it('aprova lote com múltiplos produtos e todos os seriais preenchidos', () => {
    const result = validateBatchCreation({
      code: 'LOT-2026-01',
      supplierId: 'sup-1',
      productEntries: [
        {
          productId: 'prod-tot01',
          quantity: 2,
          serialNumbers: ['TOT-01', 'TOT-02'],
        },
        {
          productId: 'prod-to02',
          quantity: 1,
          serialNumbers: ['IA-01'],
        },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it('valida rejeição de despacho central para não distribuidor', () => {
    const result = validateCentralDispatch({
      distributor: { isDistributor: false },
      currentStatus: 'EM_ESTOQUE',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('distribuidores autorizados');
  });
});
