import { describe, it, expect } from 'vitest';
import { resolveXeqmateAccountSignal } from './xeqmate-account-status-rules';

describe('resolveXeqmateAccountSignal (Opção A — Pulso Explícito)', () => {
  it('retorna INATIVO quando não há licenças ativas nem bloqueio', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 0,
      hasOpenBlock: false,
      latestEventType: null,
      latestPulseAt: null,
      latestTrigger: null,
    });
    expect(result.status).toBe('INATIVO');
  });

  it('retorna AGUARDANDO_SINAL quando há licenças ativas mas nenhum pulso enviado', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: null,
      latestPulseAt: null,
      latestTrigger: null,
    });
    expect(result.status).toBe('AGUARDANDO_SINAL');
  });

  it('retorna ATIVO quando há licenças ativas e último pulso é LICENSE_GRANTED', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_GRANTED',
      latestPulseAt: '2026-12-18T20:00:00.000Z',
      latestTrigger: 'SUPPORT_SIMULATED_RELEASE',
    });
    expect(result.status).toBe('ATIVO');
    expect(result.lastPulseAt).toBe('2026-12-18T20:00:00.000Z');
  });

  it('retorna BLOQUEADO quando há AccessBlock aberto mesmo com pulso positivo', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: true,
      latestEventType: 'LICENSE_GRANTED',
      latestPulseAt: '2026-12-18T20:00:00.000Z',
      latestTrigger: 'LICENSE_ACTIVATED',
    });
    expect(result.status).toBe('BLOQUEADO');
  });

  it('retorna BLOQUEADO quando último pulso é LICENSE_REVOKED (ex.: corte simulado)', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_REVOKED',
      latestPulseAt: '2026-12-18T20:05:00.000Z',
      latestTrigger: 'SUPPORT_SIMULATED_CUT',
    });
    expect(result.status).toBe('BLOQUEADO');
  });
});
