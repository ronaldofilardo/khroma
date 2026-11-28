import { describe, it, expect } from 'vitest';
import { listOpenBatchesForScanner, getBatchForScanner } from './equipment-batch-read';

describe('equipment-batch-read', () => {
  it('exporta as funções de leitura de lotes para scanner', () => {
    expect(typeof listOpenBatchesForScanner).toBe('function');
    expect(typeof getBatchForScanner).toBe('function');
  });
});
