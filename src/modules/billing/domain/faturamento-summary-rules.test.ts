import { describe, expect, it } from 'vitest';
import { computeHealthSummary, resolveChargeKind } from './faturamento-summary-rules';

describe('faturamento-summary-rules', () => {
  it.each([
    [0, 'ATIVACAO'],
    [1, 'ATIVACAO'],
    [2, 'MENSALIDADE'],
    [3, 'RECORRENTE'],
  ])('resolveChargeKind(%i) => %s', (sequence, expected) => {
    expect(resolveChargeKind(sequence)).toBe(expected);
  });

  it('computeHealthSummary soma totais e conta todos os status de ativação', () => {
    const summary = computeHealthSummary({
      charges: [
        { status: 'PAGA', totalAmount: 100.1 },
        { status: 'VENCIDA', totalAmount: 50.2 },
        { status: 'EMITIDA', totalAmount: 25.0 },
      ],
      contractServices: [
        { activationStatus: 'AGUARDANDO_PAGAMENTO' },
        { activationStatus: 'AGUARDANDO_LOCALIZACAO' },
        { activationStatus: 'ATIVO' },
        { activationStatus: 'BLOQUEADO' },
        { activationStatus: 'DESATIVADO' },
        { activationStatus: 'OUTRO' },
      ],
    });
    expect(summary).toEqual({
      totalBilled: 175.3,
      totalReceived: 100.1,
      totalOverdue: 50.2,
      waitingActivationCount: 2,
      activatedCount: 1,
      blockedCount: 1,
      deactivatedCount: 1,
    });
  });
});
