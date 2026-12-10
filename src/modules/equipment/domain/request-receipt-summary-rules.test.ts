import { describe, expect, it } from 'vitest';
import { summarizeRequestReceipt } from './request-receipt-summary-rules';

describe('request-receipt-summary-rules', () => {
  it('retorna AGUARDANDO quando não há atendimentos vinculados', () => {
    const summary = summarizeRequestReceipt({ quantity: 4, fulfillments: [], _count: { fulfillments: 0 } });

    expect(summary.coverageStatus).toBe('AGUARDANDO');
    expect(summary.receivedCount).toBe(0);
    expect(summary.inHandsCount).toBe(0);
  });

  it('retorna EM_TRANSITO quando os equipamentos ainda estão em trânsito ao integrador', () => {
    const summary = summarizeRequestReceipt({
      quantity: 2,
      fulfillments: [
        { inventory: { serialNumber: 'SN-1', status: 'EM_TRANSITO_INTEGRADOR' } },
        { inventory: { serialNumber: 'SN-2', status: 'EM_TRANSITO_INTEGRADOR' } },
      ],
    });

    expect(summary.coverageStatus).toBe('EM_TRANSITO');
    expect(summary.inTransitCount).toBe(2);
    expect(summary.receivedCount).toBe(0);
  });

  it('retorna PARCIAL quando apenas parte da quantidade foi recebida', () => {
    const summary = summarizeRequestReceipt({
      quantity: 3,
      fulfillments: [
        { inventory: { serialNumber: 'SN-1', status: 'CONSIGNADO_INTEGRADOR' } },
        { inventory: { serialNumber: 'SN-2', status: 'EM_TRANSITO_INTEGRADOR' } },
      ],
    });

    expect(summary.coverageStatus).toBe('PARCIAL');
    expect(summary.inHandsCount).toBe(1);
    expect(summary.inTransitCount).toBe(1);
    expect(summary.receivedCount).toBe(1);
  });

  it('retorna COMPLETO somando estoque em mãos e já instalados e ignora estornados', () => {
    const summary = summarizeRequestReceipt({
      quantity: 2,
      fulfillments: [
        { inventory: { serialNumber: 'SN-1', status: 'CONSIGNADO_INTEGRADOR' } },
        { inventory: { serialNumber: 'SN-2', status: 'INSTALADO' } },
        { inventory: { serialNumber: 'SN-3', status: 'EM_ESTOQUE' } },
        { inventory: { serialNumber: 'SN-4', status: 'ESTOQUE_GESTOR' } },
      ],
    });

    expect(summary.coverageStatus).toBe('COMPLETO');
    expect(summary.inHandsCount).toBe(1);
    expect(summary.receivedCount).toBe(2);
  });

  it('preserva sinalização de kit com cobertura 1:1', () => {
    const summary = summarizeRequestReceipt({
      quantity: 1,
      isKit: true,
      fulfillments: [{ inventory: { serialNumber: 'SN-KIT-1', status: 'CONSIGNADO_INTEGRADOR' } }],
    });

    expect(summary.isKit).toBe(true);
    expect(summary.coverageStatus).toBe('COMPLETO');
    expect(summary.receivedCount).toBe(1);
  });
});
