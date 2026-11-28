import { describe, expect, it } from 'vitest';
import {
  OPERATIONAL_FEE_AMOUNT,
  canCancelCharge,
  evaluateAccess,
  getChargePaymentOutcome,
  getOperationalFee,
  getPeriodDueDate,
  getReportPaymentOutcome,
  planConsumerCharge,
  scaleAmounts,
  sumAmounts,
} from './billing-rules';

const TODAY = new Date('2026-11-20T12:00:00.000Z');

describe('getPeriodDueDate (vencimento escolhido, clamp de mês)', () => {
  it('usa o dia escolhido quando existe no mês', () => {
    expect(getPeriodDueDate('2026-12', 25).toISOString()).toBe('2026-12-25T00:00:00.000Z');
  });

  it('faz clamp para o último dia em meses menores', () => {
    expect(getPeriodDueDate('2027-02', 31).toISOString()).toBe('2027-02-28T00:00:00.000Z');
    expect(getPeriodDueDate('2028-02', 31).toISOString()).toBe('2028-02-29T00:00:00.000Z');
    expect(getPeriodDueDate('2026-04', 31).toISOString()).toBe('2026-04-30T00:00:00.000Z');
  });
});

describe('planConsumerCharge — 3 ciclos com pró-rata (D-33)', () => {
  it('1ª cobrança: integral com vencimento imediato', () => {
    const plan = planConsumerCharge({
      sequence: 1,
      monthlyTotal: 99.9,
      firstPaymentAt: null,
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.amount).toBe(99.9);
      expect(plan.dueDate.toISOString()).toBe('2026-11-20T23:59:59.999Z');
    }
  });

  it('2ª cobrança: ponte proporcional até o vencimento (mês cheio + ponte)', () => {
    // 1º pagamento 20/11 → alinhamento 20/12 (30 dias); vencimento 25/12 = 5 dias de ponte.
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.amount).toBe(16.65); // 99,90 × 5/30
      expect(plan.dueDate.toISOString()).toBe('2026-12-25T00:00:00.000Z');
    }
  });

  it('2ª cobrança: a hora do pagamento não muda a ponte (dias de calendário)', () => {
    // Pago às 23:59 → a ponte continua contada por data: 20/12 → 25/12 = 5 dias.
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T23:59:59.000Z'),
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });
    expect(plan.ok).toBe(true);
    if (plan.ok) expect(plan.amount).toBe(16.65);
  });

  it('2ª cobrança: recusa sem quitação da 1ª', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: null,
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.reason).toContain('quitação da 1ª');
  });

  it('2ª cobrança: recusa período ainda coberto pela 1ª (vencimento antes do alinhamento)', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2026-12-05T00:00:00.000Z'), // antes de 20/12
      today: TODAY,
    });
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.reason).toContain('coberto pela 1ª cobrança');
  });

  it('3ª cobrança em diante: integral recorrente no vencimento escolhido', () => {
    const plan = planConsumerCharge({
      sequence: 3,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2027-01-25T00:00:00.000Z'),
      today: TODAY,
    });
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.amount).toBe(99.9);
      expect(plan.dueDate.toISOString()).toBe('2027-01-25T00:00:00.000Z');
    }
  });

  it('recusa faturar sem total mensal', () => {
    const plan = planConsumerCharge({
      sequence: 1,
      monthlyTotal: 0,
      firstPaymentAt: null,
      requestedDueDate: TODAY,
      today: TODAY,
    });
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.reason).toContain('Nenhum ativo ligado');
  });
});

describe('taxa operacional R$ 2,00 (Sprint E)', () => {
  it('canal Asaas cobra a taxa; canal próprio é taxa zero', () => {
    expect(getOperationalFee('ASAAS')).toBe(OPERATIONAL_FEE_AMOUNT);
    expect(getOperationalFee('OWN')).toBe(0);
  });
});

describe('scaleAmounts / sumAmounts (pró-rata com soma exata)', () => {
  it('escala preservando a soma do total alvo', () => {
    const scaled = scaleAmounts([99.9, 45.55], 5 / 30);
    expect(sumAmounts(scaled)).toBe(24.24); // (99,90 + 45,55) × 5/30 = 24,2416… → 24,24
  });

  it('fator 1 devolve os preços originais', () => {
    expect(scaleAmounts([99.9, 45.55], 1)).toEqual([99.9, 45.55]);
  });

  it('lista vazia continua vazia', () => {
    expect(scaleAmounts([], 0.5)).toEqual([]);
  });
});

describe('evaluateAccess (bloqueio auditado e liberação)', () => {
  const due = new Date('2026-11-01T00:00:00.000Z'); // vencida com folga
  const futureDue = new Date('2026-12-25T00:00:00.000Z');

  it('cobra cobrança EMITIDA vencida para VENCIDA', () => {
    const result = evaluateAccess({
      today: TODAY,
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: futureDue, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    expect(result.overdueChargeIds).toEqual([]);
    const past = evaluateAccess({
      today: TODAY,
      charges: [{ id: 'c2', consumerAccountId: 'a1', dueDate: due, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    expect(past.overdueChargeIds).toEqual(['c2']);
  });

  it('abre bloco da conta só após o prazo da política (block_after_days)', () => {
    const justDue = evaluateAccess({
      today: new Date('2026-11-03T00:00:00.000Z'), // 2 dias após vencer: dentro da tolerância
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: due, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    expect(justDue.contaBlocks).toEqual([]);

    const afterGrace = evaluateAccess({
      today: new Date('2026-11-10T00:00:00.000Z'), // 9 dias após vencer
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: due, status: 'EMITIDA' }],
      reports: [],
      blockAfterDays: 5,
    });
    expect(afterGrace.contaBlocks).toHaveLength(1);
    expect(afterGrace.contaBlocks[0]?.consumerAccountId).toBe('a1');
  });

  it('pagamento antes do prazo nunca gera bloco (charge PAGA é ignorada)', () => {
    const result = evaluateAccess({
      today: new Date('2026-12-31T00:00:00.000Z'),
      charges: [{ id: 'c1', consumerAccountId: 'a1', dueDate: due, status: 'PAGA' }],
      reports: [],
      blockAfterDays: 5,
    });
    expect(result.contaBlocks).toEqual([]);
    expect(result.overdueChargeIds).toEqual([]);
  });

  it('relatório passado da data limite vira VENCIDO e bloqueia o integrador (D-21)', () => {
    const reportDue = new Date('2026-11-15T00:00:00.000Z');
    const result = evaluateAccess({
      today: TODAY,
      charges: [],
      reports: [{ id: 'r1', dueDate: reportDue, status: 'AGUARDANDO_PAGAMENTO' }],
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

describe('transições de cobrança e relatório', () => {
  it('pagamento processa cobrança em aberto e ignora repetido/cancelado', () => {
    expect(getChargePaymentOutcome('EMITIDA')).toBe('PROCESS');
    expect(getChargePaymentOutcome('VENCIDA')).toBe('PROCESS');
    expect(getChargePaymentOutcome('PAGA')).toBe('IGNORED');
    expect(getChargePaymentOutcome('CANCELADA')).toBe('IGNORED');
    expect(getChargePaymentOutcome('ESTORNADA')).toBe('IGNORED');
  });

  it('cancelamento só antes do pagamento', () => {
    expect(canCancelCharge('EMITIDA')).toBe(true);
    expect(canCancelCharge('VENCIDA')).toBe(true);
    expect(canCancelCharge('PAGA')).toBe(false);
    expect(canCancelCharge('CANCELADA')).toBe(false);
  });

  it('quitacão do relatório processa em aberto e ignora repetida', () => {
    expect(getReportPaymentOutcome('AGUARDANDO_PAGAMENTO')).toBe('PROCESS');
    expect(getReportPaymentOutcome('VENCIDO')).toBe('PROCESS');
    expect(getReportPaymentOutcome('QUITADO')).toBe('IGNORED');
    expect(getReportPaymentOutcome('GERADO')).toBe('IGNORED');
  });
});
