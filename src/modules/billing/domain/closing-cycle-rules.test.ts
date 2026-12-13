import { describe, expect, it } from 'vitest';
import {
  computeChargedAmount,
  computeCutoffDate,
  getContestationError,
  getEmissionError,
  getRegenerationError,
} from './closing-cycle-rules';

const NOW = new Date('2026-11-22T12:00:00.000Z');
const CUTOFF = new Date('2026-11-27T12:00:00.000Z');

describe('computeCutoffDate', () => {
  it('soma os dias de contestação à data de geração', () => {
    expect(computeCutoffDate(NOW, 5).toISOString()).toBe('2026-11-27T12:00:00.000Z');
  });
});

describe('getContestationError', () => {
  it('aceita contestação antes do corte', () => {
    expect(getContestationError({ status: 'GERADO', cutoffDate: CUTOFF, now: NOW })).toBeNull();
  });

  it('recusa contestação depois do corte', () => {
    const later = new Date('2026-11-28T12:00:00.000Z');
    expect(getContestationError({ status: 'GERADO', cutoffDate: CUTOFF, now: later })).not.toBeNull();
  });

  it('recusa contestação em relatório já emitido', () => {
    expect(
      getContestationError({ status: 'AGUARDANDO_PAGAMENTO', cutoffDate: CUTOFF, now: NOW }),
    ).not.toBeNull();
  });
});

describe('getEmissionError', () => {
  it('recusa emissão antes do corte', () => {
    expect(getEmissionError({ status: 'GERADO', cutoffDate: CUTOFF, now: NOW })).toBe(
      'A contestação deste fechamento ainda está aberta.',
    );
  });

  it('aceita emissão no corte ou depois', () => {
    expect(getEmissionError({ status: 'GERADO', cutoffDate: CUTOFF, now: CUTOFF })).toBeNull();
  });
});

describe('getRegenerationError', () => {
  it('permite a primeira geração do período', () => {
    expect(getRegenerationError({ latest: null, openDisputes: 0, now: NOW })).toBeNull();
  });

  it('bloqueia nova versão com contestação aberta', () => {
    expect(
      getRegenerationError({ latest: { status: 'GERADO', cutoffDate: CUTOFF }, openDisputes: 2, now: NOW }),
    ).not.toBeNull();
  });

  it('bloqueia nova versão de relatório já emitido', () => {
    expect(
      getRegenerationError({
        latest: { status: 'AGUARDANDO_PAGAMENTO', cutoffDate: CUTOFF },
        openDisputes: 0,
        now: NOW,
      }),
    ).toBe('Fechamento já emitido, substituído ou encerrado.');
  });

  it('permite nova versão enquanto aberta e sem contestação', () => {
    expect(
      getRegenerationError({ latest: { status: 'GERADO', cutoffDate: CUTOFF }, openDisputes: 0, now: NOW }),
    ).toBeNull();
  });
});

describe('computeChargedAmount', () => {
  it('desconta o valor excluído do total, em centavos', () => {
    expect(computeChargedAmount(102.1, 0.1)).toBe(102);
  });
});
