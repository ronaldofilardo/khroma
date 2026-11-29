import { describe, expect, it } from 'vitest';
import { planConsumerCharge } from './billing-rules';

const TODAY = new Date('2026-11-20T12:00:00.000Z');

describe('planConsumerCharge — 3 ciclos com pró-rata (D-33)', () => {
  it('1ª cobrança: integral com vencimento imediato', () => {
    const plan = planConsumerCharge({
      sequence: 1,
      monthlyTotal: 99.9,
      firstPaymentAt: null,
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: true,
      amount: 99.9,
      dueDate: new Date('2026-11-20T23:59:59.999Z'),
    });
  });

  it('2ª cobrança: ponte proporcional até o vencimento (mês cheio + ponte)', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: true,
      amount: 16.65,
      dueDate: new Date('2026-12-25T00:00:00.000Z'),
    });
  });

  it('2ª cobrança: a hora do pagamento não muda a ponte (dias de calendário)', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T23:59:59.000Z'),
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({ ok: true, amount: 16.65 });
  });

  it('2ª cobrança: recusa sem quitação da 1ª', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: null,
      requestedDueDate: new Date('2026-12-25T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: false,
      reason: expect.stringContaining('quitação da 1ª'),
    });
  });

  it('2ª cobrança: recusa período ainda coberto pela 1ª (vencimento antes do alinhamento)', () => {
    const plan = planConsumerCharge({
      sequence: 2,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2026-12-05T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: false,
      reason: expect.stringContaining('coberto pela 1ª cobrança'),
    });
  });

  it('3ª cobrança em diante: integral recorrente no vencimento escolhido', () => {
    const plan = planConsumerCharge({
      sequence: 3,
      monthlyTotal: 99.9,
      firstPaymentAt: new Date('2026-11-20T12:00:00.000Z'),
      requestedDueDate: new Date('2027-01-25T00:00:00.000Z'),
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: true,
      amount: 99.9,
      dueDate: new Date('2027-01-25T00:00:00.000Z'),
    });
  });

  it('recusa faturar sem total mensal', () => {
    const plan = planConsumerCharge({
      sequence: 1,
      monthlyTotal: 0,
      firstPaymentAt: null,
      requestedDueDate: TODAY,
      today: TODAY,
    });

    expect(plan).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Nenhum ativo ligado'),
    });
  });
});
