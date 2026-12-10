import { describe, expect, it } from 'vitest';
import { sortBatchDispatchEntries, validateBatchDispatchEntries } from './batch-dispatch-rules';

describe('batch-dispatch-rules', () => {
  it('rejeita seleção em lote vazia', () => {
    const result = validateBatchDispatchEntries([]);
    expect(result.valid).toBe(false);
  });

  it('rejeita pedidos duplicados no lote', () => {
    const result = validateBatchDispatchEntries([
      { requestId: 'req-1', serialNumbers: ['SN-01'] },
      { requestId: 'req-1', serialNumbers: ['SN-02'] },
    ]);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('duplicados');
  });

  it('rejeita S/N repetido entre pedidos distintos do lote', () => {
    const result = validateBatchDispatchEntries([
      { requestId: 'req-1', serialNumbers: ['SN-01'] },
      { requestId: 'req-2', serialNumbers: ['SN-01'] },
    ]);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('SN-01');
  });

  it('aprova lote válido com seriais distintos e ordena requestIds para evitar deadlock', () => {
    const entries = [
      { requestId: 'req-b', serialNumbers: ['SN-02'] },
      { requestId: 'req-a', serialNumbers: ['SN-01'] },
    ];
    expect(validateBatchDispatchEntries(entries)).toEqual({ valid: true });
    expect(sortBatchDispatchEntries(entries).map((entry) => entry.requestId)).toEqual([
      'req-a',
      'req-b',
    ]);
  });
});
