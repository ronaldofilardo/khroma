import { describe, expect, it } from 'vitest';
import {
  hasComodatoPriceChanges,
  validateComodatoEffectiveDate,
  type ComodatoPriceRowInput,
} from './comodato-version-rules';

const CURRENT_MAP = new Map<string, ComodatoPriceRowInput>([
  ['p1', { productId: 'p1', price24: 100, price36: 80, price48: 60 }],
]);

describe('comodato-version-rules', () => {
  it('detecta ausência de alterações quando valores são idênticos', () => {
    const changed = hasComodatoPriceChanges(CURRENT_MAP, [
      { productId: 'p1', price24: 100, price36: 80, price48: 60 },
    ]);
    expect(changed).toBe(false);
  });

  it('detecta alteração quando algum prazo muda', () => {
    const changed = hasComodatoPriceChanges(CURRENT_MAP, [
      { productId: 'p1', price24: 100, price36: 85, price48: 60 },
    ]);
    expect(changed).toBe(true);
  });

  it('detecta alteração quando produto novo recebe primeiro valor', () => {
    const changed = hasComodatoPriceChanges(CURRENT_MAP, [
      { productId: 'p2', price24: 50, price36: null, price48: null },
    ]);
    expect(changed).toBe(true);
  });

  it('recusa data de vigência anterior ou igual à versão atual', () => {
    const current = { effectiveFrom: new Date('2026-12-01T00:00:00.000Z') };
    const error = validateComodatoEffectiveDate(new Date('2026-12-01T00:00:00.000Z'), current);
    expect(error).toBe('A nova vigência deve ser posterior à vigência atual.');
  });

  it('aceita data de vigência posterior à versão atual', () => {
    const current = { effectiveFrom: new Date('2026-12-01T00:00:00.000Z') };
    const error = validateComodatoEffectiveDate(new Date('2026-12-15T00:00:00.000Z'), current);
    expect(error).toBeNull();
  });
});
