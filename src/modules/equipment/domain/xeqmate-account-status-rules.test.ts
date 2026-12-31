import { describe, it, expect } from 'vitest';
import { resolveXeqmateAccountSignal } from './xeqmate-account-status-rules';

describe('resolveXeqmateAccountSignal (OK Financeiro vs Liberação Processador)', () => {
  it('retorna INATIVO quando não há licenças ativas nem bloqueio', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 0,
      hasOpenBlock: false,
      latestEventType: null,
      latestPulseAt: null,
      latestTrigger: null,
    });
    expect(result.status).toBe('INATIVO');
    expect(result.readyToRelease).toBe(false);
  });

  it('retorna AGUARDANDO_SINAL sem readyToRelease quando há licenças ativas mas nenhum pulso', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: null,
      latestPulseAt: null,
      latestTrigger: null,
    });
    expect(result.status).toBe('AGUARDANDO_SINAL');
    expect(result.readyToRelease).toBe(false);
  });

  it('retorna AGUARDANDO_SINAL com readyToRelease=true quando SUPORTE confirma pagamento (OK financeiro)', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 3,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_GRANTED',
      latestPulseAt: '2026-12-29T01:00:00.000Z',
      latestTrigger: 'LICENSE_ACTIVATED',
    });
    expect(result.status).toBe('AGUARDANDO_SINAL');
    expect(result.readyToRelease).toBe(true);
  });

  it('retorna ATIVO quando Processador ou Suporte aciona liberação explícita do sinal', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_GRANTED',
      latestPulseAt: '2026-12-18T20:00:00.000Z',
      latestTrigger: 'PROCESSOR_SIMULATED_RELEASE',
    });
    expect(result.status).toBe('ATIVO');
    expect(result.readyToRelease).toBe(false);
  });

  it('mantém ATIVO quando cliente já liberado paga mensalidade futura em dia', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 5,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_GRANTED',
      latestPulseAt: '2026-12-29T02:00:00.000Z',
      latestTrigger: 'CLOSING_SETTLED',
      hasProcessorReleaseSinceLastRevoke: true,
      hasFinancialOkSinceLastRevoke: true,
    });
    expect(result.status).toBe('ATIVO');
    expect(result.readyToRelease).toBe(false);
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
    expect(result.readyToRelease).toBe(false);
  });

  it('retorna BLOQUEADO quando último pulso é LICENSE_REVOKED (corte ou bloqueio)', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 7,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_REVOKED',
      latestPulseAt: '2026-12-18T20:05:00.000Z',
      latestTrigger: 'PROCESSOR_SIMULATED_CUT',
    });
    expect(result.status).toBe('BLOQUEADO');
  });

  it('não derruba conta com licenças ativas quando revogação é de item único (MANUALLY_DISABLED)', () => {
    const result = resolveXeqmateAccountSignal({
      activeLicenseCount: 4,
      hasOpenBlock: false,
      latestEventType: 'LICENSE_REVOKED',
      latestPulseAt: '2026-12-30T22:00:00.000Z',
      latestTrigger: 'MANUALLY_DISABLED',
      hasProcessorReleaseSinceLastRevoke: true,
    });
    expect(result.status).toBe('ATIVO');
  });
});
