import { describe, expect, it } from 'vitest';
import {
  getLinePaymentBlockReason,
  initialInvoiceStatus,
  requiresInvoice,
  resolveAggregateRunStatus,
} from './distribution-line-invoice-rules';

describe('distribution-line-invoice-rules', () => {
  it('exige NF paro Fornecedor e GESTOR e dispensa SUPORTE', () => {
    expect(requiresInvoice('FORNECEDOR')).toBe(true);
    expect(requiresInvoice('GESTOR')).toBe(true);
    expect(requiresInvoice('SUPORTE')).toBe(false);
    expect(initialInvoiceStatus('FORNECEDOR')).toBe('AGUARDANDO_NF');
    expect(initialInvoiceStatus('GESTOR')).toBe('AGUARDANDO_NF');
    expect(initialInvoiceStatus('SUPORTE')).toBe('DISPENSADA');
  });

  it('bloqueia pagamento quando NF não foi validada paro Fornecedor ou GESTOR', () => {
    expect(
      getLinePaymentBlockReason({ actor: 'FORNECEDOR', status: 'PREVISTO', invoiceStatus: 'AGUARDANDO_NF' }),
    ).toContain('Nota Fiscal');
    expect(
      getLinePaymentBlockReason({ actor: 'GESTOR', status: 'PREVISTO', invoiceStatus: 'AGUARDANDO_NF' }),
    ).toContain('Nota Fiscal');
    expect(
      getLinePaymentBlockReason({ actor: 'FORNECEDOR', status: 'PREVISTO', invoiceStatus: 'NF_VALIDADA' }),
    ).toBeNull();
    expect(
      getLinePaymentBlockReason({ actor: 'SUPORTE', status: 'PREVISTO', invoiceStatus: 'DISPENSADA' }),
    ).toBeNull();
  });

  it('bloqueia pagamento quando linha não está mais PREVISTO', () => {
    expect(
      getLinePaymentBlockReason({ actor: 'FORNECEDOR', status: 'PAGO', invoiceStatus: 'NF_VALIDADA' }),
    ).toContain('PAGO');
  });

  it('agrega status do lote conforme status individuais das linhas', () => {
    expect(resolveAggregateRunStatus([])).toBe('PREVISTO');
    expect(resolveAggregateRunStatus(['PAGO', 'PREVISTO'])).toBe('PREVISTO');
    expect(resolveAggregateRunStatus(['PAGO', 'CONCILIADO'])).toBe('PAGO');
    expect(resolveAggregateRunStatus(['CONCILIADO', 'CONCILIADO'])).toBe('CONCILIADO');
  });
});
