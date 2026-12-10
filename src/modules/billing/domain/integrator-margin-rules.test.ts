import { describe, it, expect } from 'vitest';
import {
  calculateMarginBreakdown,
  calculateCompleteMarginConfig,
} from './integrator-margin-rules';

describe('calculateMarginBreakdown', () => {
  it('calcula margem 35% sobre base R$ 350', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 150,
      comodatoAmount: 80,
      monthlyServicesAmount: 120,
      marginPercent: 35,
    });

    expect(result.baseMonthly).toBe(350);
    expect(result.marginAmount).toBe(122.5);
    expect(result.finalClientAmount).toBe(472.5);
  });

  it('margem 0% = valor final = base', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 100,
      comodatoAmount: 50,
      monthlyServicesAmount: 50,
      marginPercent: 0,
    });

    expect(result.baseMonthly).toBe(200);
    expect(result.marginAmount).toBe(0);
    expect(result.finalClientAmount).toBe(200);
  });

  it('margem 100% = valor final = 2x base', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 100,
      comodatoAmount: 0,
      monthlyServicesAmount: 0,
      marginPercent: 100,
    });

    expect(result.baseMonthly).toBe(100);
    expect(result.marginAmount).toBe(100);
    expect(result.finalClientAmount).toBe(200);
  });

  it('margem 500% permitida (livre)', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 100,
      comodatoAmount: 0,
      monthlyServicesAmount: 0,
      marginPercent: 500,
    });

    expect(result.baseMonthly).toBe(100);
    expect(result.marginAmount).toBe(500);
    expect(result.finalClientAmount).toBe(600);
  });

  it('apenas licença Khroma sem comodato nem serviços', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 200,
      comodatoAmount: 0,
      monthlyServicesAmount: 0,
      marginPercent: 25,
    });

    expect(result.baseMonthly).toBe(200);
    expect(result.marginAmount).toBe(50);
    expect(result.finalClientAmount).toBe(250);
  });
});

describe('calculateCompleteMarginConfig', () => {
  it('retorna breakdown + secondInstallment quando activationDate e dueDay fornecidos', () => {
    const result = calculateCompleteMarginConfig({
      khromaLicensePrice: 150,
      comodatoAmount: 80,
      monthlyServicesAmount: 120,
      marginPercent: 35,
      activationDate: new Date('2026-01-15'),
      dueDay: 10,
    });

    expect(result.baseMonthly).toBe(350);
    expect(result.finalClientAmount).toBe(472.5);
    expect(result.secondInstallment).toBeDefined();
    expect(result.secondInstallment?.daysDiff).toBe(26);
    expect(result.secondInstallment?.secondInstallmentAmount).toBe(293.55);
  });

  it('retorna apenas breakdown quando activationDate não fornecido', () => {
    const result = calculateCompleteMarginConfig({
      khromaLicensePrice: 150,
      comodatoAmount: 80,
      monthlyServicesAmount: 120,
      marginPercent: 35,
    });

    expect(result.baseMonthly).toBe(350);
    expect(result.finalClientAmount).toBe(472.5);
    expect(result.secondInstallment).toBeUndefined();
  });
});
