import { describe, expect, it } from 'vitest';
import {
  classifyGestorAsaasState,
  formatAsaasConnectionLabel,
  isAsaasSyncStale,
  isIntegratorAsaasEnabled,
} from './gestor-asaas-status-rules';

describe('gestor-asaas-status-rules', () => {
  const now = new Date('2026-12-20T15:00:00Z');

  it('habilita Asaas apenas quando paymentFlow = DIRETO e usesAsaas = true', () => {
    expect(isIntegratorAsaasEnabled('DIRETO', true)).toBe(true);
    expect(isIntegratorAsaasEnabled('VIA_INTEGRADOR', true)).toBe(false);
    expect(isIntegratorAsaasEnabled(null, true)).toBe(false);
    expect(isIntegratorAsaasEnabled('DIRETO', false)).toBe(false);
  });

  it('classifica NAO_USA quando Asaas está desabilitado mesmo com status salvo', () => {
    expect(
      classifyGestorAsaasState({
        paymentFlow: 'VIA_INTEGRADOR',
        usesAsaas: true,
        accountStatus: 'CONNECTED',
      }),
    ).toBe('NAO_USA');
  });

  it('classifica HABILITADO_NAO_CONECTADO quando sem conta ou DISCONNECTED', () => {
    expect(
      classifyGestorAsaasState({ paymentFlow: 'DIRETO', usesAsaas: true, accountStatus: null }),
    ).toBe('HABILITADO_NAO_CONECTADO');
    expect(
      classifyGestorAsaasState({
        paymentFlow: 'DIRETO',
        usesAsaas: true,
        accountStatus: 'DISCONNECTED',
      }),
    ).toBe('HABILITADO_NAO_CONECTADO');
  });

  it('classifica CONECTADO quando accountStatus = CONNECTED', () => {
    expect(
      classifyGestorAsaasState({
        paymentFlow: 'DIRETO',
        usesAsaas: true,
        accountStatus: 'CONNECTED',
      }),
    ).toBe('CONECTADO');
  });

  it.each(['INVALID_KEY', 'ACCOUNT_PENDING', 'WEBHOOK_ERROR'] as const)(
    'classifica %s como ERRO_CONEXAO',
    (accountStatus) => {
      expect(
        classifyGestorAsaasState({ paymentFlow: 'DIRETO', usesAsaas: true, accountStatus }),
      ).toBe('ERRO_CONEXAO');
    },
  );

  it('detecta revisão antiga apenas para CONECTADO com sync nulo ou > 7 dias', () => {
    const sevenDaysAgo = new Date('2026-12-13T15:00:00Z');
    const eightDaysAgo = new Date('2026-12-12T15:00:00Z');

    expect(isAsaasSyncStale('CONECTADO', null, now)).toBe(true);
    expect(isAsaasSyncStale('CONECTADO', sevenDaysAgo, now)).toBe(false);
    expect(isAsaasSyncStale('CONECTADO', eightDaysAgo, now)).toBe(true);
    expect(isAsaasSyncStale('NAO_USA', null, now)).toBe(false);
  });

  it('formata rótulos pt-BR dos 4 estados', () => {
    expect(formatAsaasConnectionLabel('NAO_USA')).toBe('Não usa Asaas');
    expect(formatAsaasConnectionLabel('HABILITADO_NAO_CONECTADO')).toBe('Pendente conexão');
    expect(formatAsaasConnectionLabel('CONECTADO')).toBe('Conectado');
    expect(formatAsaasConnectionLabel('ERRO_CONEXAO')).toBe('Erro na conexão');
  });
});
