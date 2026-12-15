import { describe, expect, it } from 'vitest';
import { deriveComodatoSummary, type ComodatoInstallmentSnapshot } from './stock-comodato-rules';

const REF_NOW = new Date('2026-12-15T12:00:00Z');

const makeInstallment = (patch: Partial<ComodatoInstallmentSnapshot> = {}): ComodatoInstallmentSnapshot => ({
  status: 'EMITIDA',
  dueDate: new Date('2027-01-10T00:00:00Z'),
  paidAt: null,
  integratorReportedPaidAt: null,
  ...patch,
});

describe('deriveComodatoSummary', () => {
  it('retorna NONE sem vínculo ativo ou reservado', () => {
    const summary = deriveComodatoSummary(
      [{ linkStatus: 'REPLACED_RMA', totalInstallments: 24, installments: [] }],
      REF_NOW,
    );
    expect(summary.state).toBe('NONE');
  });

  it('retorna RESERVED e contabiliza pagamento informado pelo integrador', () => {
    const summary = deriveComodatoSummary(
      [{
        linkStatus: 'RESERVED',
        totalInstallments: 24,
        installments: [makeInstallment({ integratorReportedPaidAt: new Date('2026-12-14T10:00:00Z') })],
      }],
      REF_NOW,
    );
    expect(summary).toMatchObject({ state: 'RESERVED', paidCount: 0, totalCount: 24, reportedPendingCount: 1 });
  });

  it('retorna OVERDUE quando parcela emitida já venceu sem pagamento', () => {
    const summary = deriveComodatoSummary(
      [{
        linkStatus: 'ACTIVE',
        totalInstallments: 24,
        installments: [
          makeInstallment({ status: 'PAGA', paidAt: new Date('2026-11-10T00:00:00Z') }),
          makeInstallment({ status: 'EMITIDA', dueDate: new Date('2026-12-01T00:00:00Z') }),
        ],
      }],
      REF_NOW,
    );
    expect(summary).toMatchObject({ state: 'OVERDUE', paidCount: 1, overdueCount: 1 });
  });

  it('retorna PAID_OFF quando todas as parcelas estão pagas', () => {
    const summary = deriveComodatoSummary(
      [{
        linkStatus: 'ACTIVE',
        totalInstallments: 2,
        installments: [
          makeInstallment({ status: 'PAGA', paidAt: new Date('2026-11-10T00:00:00Z') }),
          makeInstallment({ status: 'PAGA', paidAt: new Date('2026-12-10T00:00:00Z') }),
        ],
      }],
      REF_NOW,
    );
    expect(summary).toMatchObject({ state: 'PAID_OFF', paidCount: 2, totalCount: 2 });
  });
});
