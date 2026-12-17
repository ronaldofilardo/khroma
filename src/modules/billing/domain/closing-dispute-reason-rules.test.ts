import { describe, expect, it } from 'vitest';
import { validateDisputeReason } from './closing-dispute-reason-rules';

describe('validateDisputeReason', () => {
  it('aceita motivos estruturados sem texto livre obrigatório', () => {
    expect(validateDisputeReason('LICENCA_INATIVA')).toEqual({
      ok: true,
      reason: 'Licença inativa antes do período',
    });
    expect(validateDisputeReason('EQUIPAMENTO_DEVOLVIDO', 'Devolvido dia 05')).toEqual({
      ok: true,
      reason: 'Equipamento devolvido ou recolhido: Devolvido dia 05',
    });
  });

  it('exige justificativa mínima de 5 caracteres quando o motivo é OUTRA', () => {
    expect(validateDisputeReason('OUTRA', 'abc')).toMatchObject({ ok: false });
    expect(validateDisputeReason('OUTRA', 'Cobrança duplicada na conta Alpha')).toEqual({
      ok: true,
      reason: 'Cobrança duplicada na conta Alpha',
    });
  });
});
