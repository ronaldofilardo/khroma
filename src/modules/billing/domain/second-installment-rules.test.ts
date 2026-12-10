import { describe, it, expect } from 'vitest';
import { calculateSecondInstallment } from './second-installment-rules';

describe('calculateSecondInstallment', () => {
  it('ativação 15/01, dueDay 10 = 26 dias correção (jan 31 dias)', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 350,
      activationDate: new Date('2026-01-15'),
      dueDay: 10,
    });

    expect(result.daysDiff).toBe(26);
    expect(result.daysInMonth).toBe(31);
    expect(result.dailyRate).toBe(11.2903);
    expect(result.secondInstallmentAmount).toBe(293.55);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-02-10');
  });

  it('ativação no dueDay = 0 dias = valor 0', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 300,
      activationDate: new Date('2026-01-10'),
      dueDay: 10,
    });

    expect(result.daysDiff).toBe(0);
    expect(result.secondInstallmentAmount).toBe(0);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-01-10');
  });

  it('ativação antes do dueDay no mesmo mês', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 300,
      activationDate: new Date('2026-01-05'),
      dueDay: 10,
    });

    expect(result.daysDiff).toBe(5);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-01-10');
  });

  it('ativação dia 30 em mês de 30 dias (abril), dueDay 10', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 300,
      activationDate: new Date('2026-04-30'),
      dueDay: 10,
    });

    expect(result.daysDiff).toBe(10);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-05-10');
  });

  it('fevereiro ano não bissexto, ativação 28/02, dueDay 10', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 280,
      activationDate: new Date('2026-02-28'),
      dueDay: 10,
    });

    expect(result.daysInMonth).toBe(28);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-03-10');
  });

  it('fevereiro ano bissexto, ativação 29/02, dueDay 10', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 290,
      activationDate: new Date('2024-02-29'),
      dueDay: 10,
    });

    expect(result.daysInMonth).toBe(29);
    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2024-03-10');
  });

  it('dueDay 31 em mês de 30 dias ajusta para 30', () => {
    const result = calculateSecondInstallment({
      baseMonthly: 300,
      activationDate: new Date('2026-04-15'),
      dueDay: 31,
    });

    expect(result.monthTurnover.toISOString().split('T')[0]).toBe('2026-05-30');
  });

  it('lança erro para dueDay inválido', () => {
    expect(() =>
      calculateSecondInstallment({
        baseMonthly: 100,
        activationDate: new Date('2026-01-15'),
        dueDay: 0,
      }),
    ).toThrow('dueDay deve estar entre 1 e 31');
  });

  it('lança erro para dueDay acima de 31', () => {
    expect(() =>
      calculateSecondInstallment({
        baseMonthly: 100,
        activationDate: new Date('2026-01-15'),
        dueDay: 32,
      }),
    ).toThrow('dueDay deve estar entre 1 e 31');
  });
});
