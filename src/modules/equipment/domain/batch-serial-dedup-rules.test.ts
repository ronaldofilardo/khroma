import { describe, it, expect } from 'vitest';
import {
  findDuplicateSerialEntries,
  findFirstDuplicateSerial,
  normalizeSerialNumber,
} from './batch-serial-dedup-rules';

describe('Batch Serial Dedup Rules', () => {
  it('normaliza espaço e caixa de número de série', () => {
    expect(normalizeSerialNumber('  abc-123  ')).toBe('ABC-123');
  });

  it('detecta duplicado case-insensitive ignorando vazios', () => {
    const result = findDuplicateSerialEntries([
      ['  abc-1 ', '', '   '],
      ['ABC-1', 'xyz-2'],
    ]);
    expect(result.duplicates).toEqual(['ABC-1']);
    expect(result.duplicateSet.has('ABC-1')).toBe(true);
  });

  it('retorna todos os seriais duplicados distintos entre produtos', () => {
    const result = findDuplicateSerialEntries([
      ['sn-01', 'sn-02', 'sn-01'],
      ['SN-02', 'sn-03', 'sn-03'],
    ]);
    expect(result.duplicates).toEqual(['SN-01', 'SN-02', 'SN-03']);
  });

  it('retorna null quando não há duplicados', () => {
    expect(findFirstDuplicateSerial([['SN-01', 'SN-02'], ['SN-03']])).toBeNull();
  });

  it('retorna o primeiro duplicado normalizado em findFirstDuplicateSerial', () => {
    expect(findFirstDuplicateSerial([['tot-1', 'TOT-1']])).toBe('TOT-1');
  });
});
