import { describe, it, expect } from 'vitest';
import { validateOpenBatchCreation } from './open-batch-rules';

describe('Open Batch Rules', () => {
  it('rejeita lote aberto com código menor que 3 caracteres', () => {
    const result = validateOpenBatchCreation({
      code: 'AB',
      supplierId: 'sup-1',
      productEntries: [{ productId: 'prod-1', quantity: 5 }],
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('ao menos 3 caracteres');
  });

  it('rejeita lote aberto sem fornecedor', () => {
    const result = validateOpenBatchCreation({
      code: 'LOTE-100',
      supplierId: '',
      productEntries: [{ productId: 'prod-1', quantity: 5 }],
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Fornecedor / Fornecedor deve ser selecionado');
  });

  it('rejeita lote aberto com quantidade zero ou negativa', () => {
    const result = validateOpenBatchCreation({
      code: 'LOTE-100',
      supplierId: 'sup-1',
      productEntries: [{ productId: 'prod-1', quantity: 0 }],
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('maior que zero');
  });

  it('aprova lote aberto válido com múltiplos produtos e quantidades esperadas', () => {
    const result = validateOpenBatchCreation({
      code: 'LOTE-100',
      supplierId: 'sup-1',
      productEntries: [
        { productId: 'prod-totem', quantity: 12 },
        { productId: 'prod-camera', quantity: 48 },
      ],
    });
    expect(result.valid).toBe(true);
  });
});
