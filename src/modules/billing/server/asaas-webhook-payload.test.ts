import { describe, expect, it } from 'vitest';
import { parseGlobalAsaasWebhookPayload } from './asaas-webhook-payload';

describe('parseGlobalAsaasWebhookPayload', () => {
  it('aceita payload nativo Asaas v3 para PAYMENT_RECEIVED', () => {
    const parsed = parseGlobalAsaasWebhookPayload({
      id: 'evt_native_1',
      event: 'PAYMENT_RECEIVED',
      payment: { id: 'pay_123', status: 'RECEIVED', value: 150.5 },
    });

    expect(parsed).toEqual({
      eventId: 'evt_native_1',
      eventType: 'PAYMENT_RECEIVED',
      paymentId: 'pay_123',
      status: 'RECEIVED',
      value: 150.5,
      deleted: undefined,
    });
  });

  it('aceita PAYMENT_OVERDUE e PAYMENT_RECEIVED_IN_CASH_UNDONE', () => {
    const overdue = parseGlobalAsaasWebhookPayload({
      id: 'evt_overdue_1',
      event: 'PAYMENT_OVERDUE',
      payment: { id: 'pay_456', status: 'OVERDUE' },
    });
    const undone = parseGlobalAsaasWebhookPayload({
      id: 'evt_undone_1',
      event: 'PAYMENT_RECEIVED_IN_CASH_UNDONE',
      payment: { id: 'pay_789' },
    });

    expect(overdue.eventType).toBe('PAYMENT_OVERDUE');
    expect(undone.eventType).toBe('PAYMENT_RECEIVED_IN_CASH_UNDONE');
  });

  it('rejeita formato legado com eventId/type/charge', () => {
    expect(() =>
      parseGlobalAsaasWebhookPayload({
        eventId: 'evt_legacy_1',
        type: 'PAYMENT_RECEIVED',
        payment: { charge: 'pay_123' },
      }),
    ).toThrow('Payload de webhook inválido.');
  });
});
