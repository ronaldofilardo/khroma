import { describe, expect, it } from 'vitest';
import { evaluateAccess } from './billing-rules';

const TODAY = new Date('2026-11-20T12:00:00.000Z');
const DUE = new Date('2026-11-01T00:00:00.000Z');
const FUTURE_DUE = new Date('2026-12-25T00:00:00.000Z');

describe('evaluateAccess (bloqueio auditado e liberação)', () => {
  it('cobra cobrança EMITIDA vencida para VENCIDA', () => {
    const result = evaluateAccess({
      today: TODAY,
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: FUTURE_DUE, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    const past = evaluateAccess({
      today: TODAY,
      charges: [{ id: 'c2', consumerAccountId: 'a1', dueDate: DUE, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });

    expect(result.overdueChargeIds).toEqual([]);
    expect(past.overdueChargeIds).toEqual(['c2']);
  });

  it('abre bloco da conta só após o prazo da política (block_after_days)', () => {
    const justDue = evaluateAccess({
      today: new Date('2026-11-03T00:00:00.000Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: DUE, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    const afterGrace = evaluateAccess({
      today: new Date('2026-11-10T00:00:00.000Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: DUE, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });

    expect(justDue.contaBlocks).toEqual([]);
    expect(afterGrace.contaBlocks).toHaveLength(1);
    expect(afterGrace.contaBlocks[0]?.consumerAccountId).toBe('a1');
  });

  it('pagamento antes do prazo nunca gera bloco (charge PAGA é ignorada)', () => {
    const result = evaluateAccess({
      today: new Date('2026-12-31T00:00:00.000Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: DUE, status: 'PAGA' }],
      reports: [],
      blockAfterDays: 5,
    });

    expect(result.contaBlocks).toEqual([]);
    expect(result.overdueChargeIds).toEqual([]);
  });

  it('relatório passado da data limite vira VENCIDO e bloqueia o integrador (D-21)', () => {
    const result = evaluateAccess({
      today: TODAY,
      charges: [],
      reports: [{ id: 'r1', dueDate: new Date('2026-11-15T00:00:00.000Z'), status: 'AGUARDANDO_PAGAMENTO' }],
      blockAfterDays: 5,
    });

    expect(result.overdueReportIds).toEqual(['r1']);
    expect(result.integradorBlock).toBe(true);
  });

  it('relatório quitado não bloqueia', () => {
    const result = evaluateAccess({
      today: TODAY,
      charges: [],
      reports: [{ id: 'r1', dueDate: new Date('2026-11-15T00:00:00.000Z'), status: 'QUITADO' }],
      blockAfterDays: 5,
    });

    expect(result.integradorBlock).toBe(false);
    expect(result.overdueReportIds).toEqual([]);
  });
});
