import { describe, expect, it } from 'vitest';
import { buildAccountActivation } from './activation-serialization';

const SENT_DATE = new Date('2026-12-15T12:00:00Z');
const DUE_DATE = new Date('2026-12-25T23:59:59Z');

describe('buildAccountActivation — boleto unificado e referencia', () => {
  it('propaga boletoReference, dueDate, totalAmount e rotulo Licenca + Comodato', () => {
    const result = buildAccountActivation(
      [
        {
          id: 'chg-1',
          consumerAccountId: 'acc-1',
          status: 'EMITIDA',
          split: 'SERVICO',
          confirmedBy: null,
          boletoSentAt: SENT_DATE,
          integratorReportedPaidAt: null,
          boletoReference: 'NOSSO-NUM-9988',
          dueDate: DUE_DATE,
          totalAmount: '450.00',
          items: [{ id: 'ci-com-1' }],
        },
      ],
      'acc-1',
      true,
    );

    expect(result.activationGroups).toHaveLength(1);
    expect(result.activationGroups[0]).toMatchObject({
      chargeId: 'chg-1',
      label: 'Licença + Comodato',
      step: 'BOLETO_ENVIADO',
      canReportPayment: true,
      boletoReference: 'NOSSO-NUM-9988',
      totalAmount: 450,
      hasComodato: true,
    });
    expect(result.activationGroups[0]?.dueDate).toBe(DUE_DATE.toISOString());
  });
});
