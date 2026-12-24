import { describe, expect, it } from 'vitest';
import {
  computeSuporteDispatchSummary,
  matchesSuporteDispatchFilters,
  resolveDispatchShipmentStatus,
  type DispatchStatusTarget,
} from './suporte-dispatch-status-rules';

const nowMs = new Date('2026-12-20T12:00:00.000Z').getTime();

const baseReq: DispatchStatusTarget = {
  requestCode: 'SOL-10',
  status: 'ATENDIDO',
  notes: 'nota teste',
  createdAt: new Date('2026-12-19T12:00:00.000Z'),
  product: { code: 'CAM-1', name: 'Camera Pro' },
  requesterOrg: { name: 'Dist Sul', isDistributor: true },
  consumerAccount: { name: 'Cliente X' },
  originRequest: { requestCode: 'ORIG-1', requesterOrg: { name: 'Int Orig' } },
  fulfillments: [{ inventory: { serialNumber: 'SN-1', status: 'EM_TRANSITO_GESTOR' } }],
  dispatchInvoiceNumbers: [],
};

describe('suporte-dispatch-status-rules extra', () => {
  it('resolve status de expedição para PENDENTE, RECUSADO, CANCELADO, EM_TRANSITO e ENTREGUE', () => {
    expect(resolveDispatchShipmentStatus({ ...baseReq, status: 'PENDENTE' })).toBe('PENDENTE');
    expect(resolveDispatchShipmentStatus({ ...baseReq, status: 'RECUSADO' })).toBe('RECUSADO');
    expect(resolveDispatchShipmentStatus({ ...baseReq, status: 'CANCELADO' })).toBe('CANCELADO');
    expect(resolveDispatchShipmentStatus(baseReq)).toBe('EM_TRANSITO');
    expect(
      resolveDispatchShipmentStatus({
        ...baseReq,
        requesterOrg: { name: 'Int', isDistributor: false },
        fulfillments: [{ inventory: { serialNumber: 'SN-2', status: 'INSTALADO' } }],
      }),
    ).toBe('ENTREGUE');
  });

  it('calcula resumo e aplica filtros de busca, NF, destinatário e período', () => {
    const summary = computeSuporteDispatchSummary([
      baseReq,
      { ...baseReq, status: 'PENDENTE', dispatchInvoiceNumbers: ['NF-1'] },
    ]);
    expect(summary).toMatchObject({ pending: 1, dispatchedWithoutInvoice: 1, inTransit: 1, delivered: 0 });

    expect(
      matchesSuporteDispatchFilters(baseReq, {
        searchQuery: 'SN-1', shipmentStatus: 'EM_TRANSITO', recipientType: 'DISTRIBUTOR',
        periodDays: 7, withoutInvoiceOnly: true, referenceNowMs: nowMs,
      }),
    ).toBe(true);

    expect(
      matchesSuporteDispatchFilters(baseReq, {
        searchQuery: 'nao-existe', shipmentStatus: 'ALL', recipientType: 'INTEGRATOR',
        periodDays: 0, withoutInvoiceOnly: false, referenceNowMs: nowMs,
      }),
    ).toBe(false);
  });
});
