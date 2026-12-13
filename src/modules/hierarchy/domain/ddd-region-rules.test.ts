import { describe, expect, it } from 'vitest';
import { extractPhoneDdd, resolveDddRegionLabel } from './ddd-region-rules';

describe('ddd-region-rules', () => {
  it('extrai DDD de telefones locais e com código 55', () => {
    expect(extractPhoneDdd('(11) 98765-4321')).toBe('11');
    expect(extractPhoneDdd('+55 41 99999-0000')).toBe('41');
    expect(extractPhoneDdd('557133334444')).toBe('71');
  });

  it('retorna null para telefone ausente ou inválido', () => {
    expect(extractPhoneDdd(null)).toBeNull();
    expect(extractPhoneDdd('12345')).toBeNull();
    expect(extractPhoneDdd('00999999999')).toBeNull();
  });

  it('resolve rótulo regional pelo DDD', () => {
    expect(resolveDddRegionLabel('11')).toBe('DDD 11 · SP (Capital/Interior)');
    expect(resolveDddRegionLabel('61')).toBe('DDD 61 · Centro-Oeste / Norte');
    expect(resolveDddRegionLabel(null)).toBe('Sem DDD');
  });
});
