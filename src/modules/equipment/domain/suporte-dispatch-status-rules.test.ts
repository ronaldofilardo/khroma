import { describe, it, expect } from 'vitest';
import {
  computeSuporteDispatchSummary,
  matchesSuporteDispatchFilters,
  resolveDispatchShipmentStatus,
  type DispatchStatusTarget,
} from './suporte-dispatch-status-rules';

const baseNow = new Date('2026-12-10T12:00:00Z').getTime();

const pendingReq: DispatchStatusTarget = {
  requestCode: 'REQ-1',
  status: 'PENDENTE',
  createdAt: '2026-12-09T10:00:00Z',
  product: { code: 'XT01', name: 'Totem' },
  requesterOrg: { name: 'Gestor Sul', isDistributor: true },
};

const inTransitNoNfReq: DispatchStatusTarget = {
  requestCode: 'REQ-2',
  status: 'ATENDIDO',
  createdAt: '2026-12-08T10:00:00Z',
  product: { code: 'XT01', name: 'Totem' },
  requesterOrg: { name: 'Int Direto', isDistributor: false },
  fulfillments: [{ inventory: { serialNumber: 'SN-999', status: 'EM_TRANSITO_INTEGRADOR' } }],
  dispatchInvoiceNumbers: [],
};

const deliveredWithNfReq: DispatchStatusTarget = {
  requestCode: 'REQ-3',
  status: 'ATENDIDO',
  createdAt: '2026-10-01T10:00:00Z',
  product: { code: 'XT02', name: 'Mini' },
  requesterOrg: { name: 'Gestor Norte', isDistributor: true },
  originRequest: { requestCode: 'REQ-0', requesterOrg: { name: 'Int Origem' } },
  fulfillments: [{ inventory: { serialNumber: 'SN-555', status: 'ESTOQUE_GESTOR' } }],
  dispatchInvoiceNumbers: ['NF-888'],
};

describe('Suporte Dispatch Status Rules', () => {
  it('resolve status de expedição real', () => {
    expect(resolveDispatchShipmentStatus(pendingReq)).toBe('PENDENTE');
    expect(resolveDispatchShipmentStatus(inTransitNoNfReq)).toBe('EM_TRANSITO');
    expect(resolveDispatchShipmentStatus(deliveredWithNfReq)).toBe('ENTREGUE');
  });

  it('não regride status do distribuidor para EM_TRANSITO durante a 2ª perna ao integrador', () => {
    const secondLegReq: DispatchStatusTarget = {
      ...deliveredWithNfReq,
      fulfillments: [{ inventory: { serialNumber: 'SN-555', status: 'EM_TRANSITO_INTEGRADOR' } }],
    };
    const firstLegReq: DispatchStatusTarget = {
      ...deliveredWithNfReq,
      fulfillments: [{ inventory: { serialNumber: 'SN-555', status: 'EM_TRANSITO_GESTOR' } }],
    };

    expect(resolveDispatchShipmentStatus(secondLegReq)).toBe('ENTREGUE');
    expect(resolveDispatchShipmentStatus(firstLegReq)).toBe('EM_TRANSITO');
  });

  it('computa resumo de expedição e remessas sem NF', () => {
    expect(computeSuporteDispatchSummary([pendingReq, inTransitNoNfReq, deliveredWithNfReq])).toEqual({
      pending: 1,
      dispatchedWithoutInvoice: 1,
      inTransit: 1,
      delivered: 1,
    });
  });

  it('filtra por NF de remessa, S/N, integrador de origem e período', () => {
    const baseFilter = { shipmentStatus: 'ALL' as const, recipientType: 'ALL' as const, periodDays: 0, withoutInvoiceOnly: false, referenceNowMs: baseNow };
    expect(matchesSuporteDispatchFilters(deliveredWithNfReq, { ...baseFilter, searchQuery: 'nf-888' })).toBe(true);
    expect(matchesSuporteDispatchFilters(deliveredWithNfReq, { ...baseFilter, searchQuery: 'Int Origem' })).toBe(true);
    expect(matchesSuporteDispatchFilters(inTransitNoNfReq, { ...baseFilter, searchQuery: 'sn-999', withoutInvoiceOnly: true })).toBe(true);
    expect(matchesSuporteDispatchFilters(deliveredWithNfReq, { ...baseFilter, searchQuery: '', periodDays: 30 })).toBe(false);
  });
});
