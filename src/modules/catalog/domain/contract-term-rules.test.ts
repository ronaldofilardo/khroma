import { describe, expect, it } from 'vitest';
import {
  isValidContractTermMonths,
  resolveContractTermMonths,
  resolvePriceForTerm,
} from './contract-term-rules';
import { findCurrentLicensePrice } from './catalog-vigency-rules';

describe('contract-term-rules & vigency by term', () => {
  it('valida e normaliza prazos de 24, 36 e 48 meses com fallback para 24', () => {
    expect(isValidContractTermMonths(24)).toBe(true);
    expect(isValidContractTermMonths(36)).toBe(true);
    expect(isValidContractTermMonths(48)).toBe(true);
    expect(isValidContractTermMonths(12)).toBe(false);
    expect(resolveContractTermMonths(36)).toBe(36);
    expect(resolveContractTermMonths(null)).toBe(24);
  });

  it('resolve preço por prazo com fallback para 24m quando prazo solicitado não existe', () => {
    const prices = { 24: 75, 36: 68.49, 48: null };
    expect(resolvePriceForTerm(prices, 36, 75)).toBe(68.49);
    expect(resolvePriceForTerm(prices, 48, 75)).toBe(75);
  });

  it('seleciona vigência correta em findCurrentLicensePrice filtrando por termMonths', () => {
    const at = new Date('2026-12-15T12:00:00.000Z');
    const prices = [
      { termMonths: 24, amount: 75, validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
      { termMonths: 36, amount: 68.49, validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
      { termMonths: 48, amount: 62.55, validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
    ];
    expect(findCurrentLicensePrice(prices, at, 24)?.amount).toBe(75);
    expect(findCurrentLicensePrice(prices, at, 36)?.amount).toBe(68.49);
    expect(findCurrentLicensePrice(prices, at, 48)?.amount).toBe(62.55);
  });
});
