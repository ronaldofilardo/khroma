import { describe, expect, it } from 'vitest';
import { computeProrataAmount, getLicenseTiming } from './license-cycle-rules';

describe('getLicenseTiming (ciclo da licença no fechamento)', () => {
  it('não cobra no fechamento a 1ª licença, ativada no próprio mês', () => {
    expect(getLicenseTiming(new Date('2026-11-05T12:00:00.000Z'), '2026-11')).toEqual({ kind: 'SKIP' });
  });

  it('não cobra licença ativada depois do período fechado', () => {
    expect(getLicenseTiming(new Date('2026-12-01T12:00:00.000Z'), '2026-11')).toEqual({ kind: 'SKIP' });
  });

  it('cobra a 2ª parcela pro-rata no mês seguinte à ativação', () => {
    expect(getLicenseTiming(new Date('2026-10-10T12:00:00.000Z'), '2026-11')).toEqual({
      kind: 'PRORATA',
      activationDate: new Date('2026-10-10T12:00:00.000Z'),
      cycle: 2,
    });
  });

  it('cobra a 3ª parcela em diante por valor cheio', () => {
    expect(getLicenseTiming(new Date('2026-09-01T12:00:00.000Z'), '2026-11')).toEqual({
      kind: 'FULL',
      cycle: 3,
    });
  });

  it('mantém cheia a licença sem data de ativação (dado antigo)', () => {
    expect(getLicenseTiming(null, '2026-11')).toEqual({ kind: 'FULL', cycle: null });
  });
});

describe('computeProrataAmount (2ª parcela pelo motor D-33)', () => {
  it('calcula o valor diário sobre os dias entre ativação e virada', () => {
    const result = computeProrataAmount(new Date('2026-10-10T12:00:00.000Z'), 100, 25);
    expect(result).toEqual({ amount: 48.39, daysDiff: 15 });
  });
});
