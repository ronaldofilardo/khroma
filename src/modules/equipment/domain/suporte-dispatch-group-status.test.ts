import { describe, expect, it } from 'vitest';
import {
  hasGroupMissingInvoice,
  resolveGroupShipmentStatus,
} from './suporte-dispatch-group-status';

const BASE_REQ = {
  createdAt: '2026-12-17T10:00:00Z',
  product: { code: 'CAM01', name: 'Câmera' },
  requesterOrg: { name: 'Gestor SP', isDistributor: true },
};

describe('suporte-dispatch-group-status', () => {
  it('prioriza PENDENTE quando grupo de kit possui item entregue e item pendente', () => {
    const status = resolveGroupShipmentStatus([
      { ...BASE_REQ, status: 'ATENDIDO', fulfillments: [{ inventory: { serialNumber: 'S1', status: 'ESTOQUE_GESTOR' } }] },
      { ...BASE_REQ, status: 'PENDENTE', fulfillments: [] },
    ]);
    expect(status).toBe('PENDENTE');
  });

  it('retorna EM_TRANSITO quando não há pendentes e há item em trânsito', () => {
    const status = resolveGroupShipmentStatus([
      { ...BASE_REQ, status: 'ATENDIDO', fulfillments: [{ inventory: { serialNumber: 'S1', status: 'ESTOQUE_GESTOR' } }] },
      { ...BASE_REQ, status: 'ATENDIDO', fulfillments: [{ inventory: { serialNumber: 'S2', status: 'EM_TRANSITO_GESTOR' } }] },
    ]);
    expect(status).toBe('EM_TRANSITO');
  });

  it('detecta NF ausente em qualquer pedido atendido do grupo', () => {
    expect(
      hasGroupMissingInvoice([
        { ...BASE_REQ, status: 'ATENDIDO', dispatchInvoiceNumbers: ['NF-10'] },
        { ...BASE_REQ, status: 'ATENDIDO', dispatchInvoiceNumbers: [] },
      ]),
    ).toBe(true);
  });
});
