import { describe, expect, it } from 'vitest';
import { formatComodatoChip, STOCK_LICENSE_LABELS } from './stock-billing-labels';

describe('stock-billing-labels', () => {
  it('expõe labels de licença para todos os estados', () => {
    expect(STOCK_LICENSE_LABELS.UP_TO_DATE.tone).toBe('active');
    expect(STOCK_LICENSE_LABELS.OVERDUE.tone).toBe('danger');
  });

  it('formata chip de comodato para NONE, RESERVED, OVERDUE, PAID_OFF e ACTIVE', () => {
    expect(formatComodatoChip({ state: 'NONE', paidCount: 0, totalCount: 0, reportedPendingCount: 0, overdueCount: 0 })).toEqual({
      label: 'Sem comodato',
      tone: 'neutral',
    });
    expect(formatComodatoChip({ state: 'RESERVED', paidCount: 0, totalCount: 12, reportedPendingCount: 1, overdueCount: 0 }).label).toContain(
      'pagto informado',
    );
    expect(formatComodatoChip({ state: 'RESERVED', paidCount: 0, totalCount: 12, reportedPendingCount: 0, overdueCount: 0 }).label).toContain(
      'pendente',
    );
    expect(formatComodatoChip({ state: 'OVERDUE', paidCount: 2, totalCount: 12, reportedPendingCount: 0, overdueCount: 1 })).toEqual({
      label: 'Atrasado (2/12)',
      tone: 'danger',
    });
    expect(formatComodatoChip({ state: 'PAID_OFF', paidCount: 12, totalCount: 12, reportedPendingCount: 0, overdueCount: 0 })).toEqual({
      label: 'Quitado (12/12)',
      tone: 'active',
    });
    expect(formatComodatoChip({ state: 'ACTIVE', paidCount: 5, totalCount: 12, reportedPendingCount: 0, overdueCount: 0 })).toEqual({
      label: 'Ativo (5/12)',
      tone: 'info',
    });
  });
});
