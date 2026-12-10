import { describe, expect, it } from 'vitest';
import {
  countIntegratorRequestsByStatus,
  isOpenIntegratorRequest,
  matchesIntegratorRequestFilters,
  partitionIntegratorRequests,
  type FilterableIntegratorRequest,
} from './integrator-request-filter-rules';

describe('integrator-request-filter-rules', () => {
  const sampleRequests: readonly (FilterableIntegratorRequest & { readonly code: string })[] = [
    { code: 'P1', status: 'PENDENTE', quantity: 2, consumerAccountId: 'c-1' },
    { code: 'E1', status: 'ENCAMINHADO_SUPORTE', quantity: 1 },
    {
      code: 'T1',
      status: 'ATENDIDO',
      quantity: 2,
      fulfillments: [{ inventory: { serialNumber: 'SN-1', status: 'EM_TRANSITO_INTEGRADOR' } }],
    },
    {
      code: 'PA1',
      status: 'ATENDIDO',
      quantity: 2,
      consumerAccount: { name: 'Condomínio' },
      fulfillments: [{ inventory: { serialNumber: 'SN-2', status: 'CONSIGNADO_INTEGRADOR' } }],
    },
    {
      code: 'C1',
      status: 'ATENDIDO',
      quantity: 1,
      fulfillments: [{ inventory: { serialNumber: 'SN-3', status: 'CONSIGNADO_INTEGRADOR' } }],
    },
    { code: 'X1', status: 'CANCELADO', quantity: 1 },
    { code: 'R1', status: 'RECUSADO', quantity: 1 },
  ];

  it('particiona pedidos abertos (pendentes, encaminhados, em trânsito ou parciais) separados do histórico', () => {
    const partitioned = partitionIntegratorRequests(sampleRequests);

    expect(partitioned.open.map((req) => req.code)).toEqual(['P1', 'E1', 'T1', 'PA1']);
    expect(partitioned.history.map((req) => req.code)).toEqual(['C1', 'X1', 'R1']);
    expect(isOpenIntegratorRequest(sampleRequests[4]!)).toBe(false);
  });

  it('calcula contadores de status corretamente para os pills de filtro', () => {
    const counts = countIntegratorRequestsByStatus(sampleRequests);

    expect(counts).toEqual({
      all: 7,
      pending: 2,
      inTransit: 2,
      released: 3,
      closed: 2,
    });
  });

  it('filtra por status e finalidade combinados (cliente vs estoque próprio)', () => {
    const consumerOnly = sampleRequests.filter((req) => matchesIntegratorRequestFilters(req, 'all', 'consumer'));
    const stockReleased = sampleRequests.filter((req) => matchesIntegratorRequestFilters(req, 'released', 'stock'));
    const closedOnly = sampleRequests.filter((req) => matchesIntegratorRequestFilters(req, 'closed', 'all'));

    expect(consumerOnly.map((req) => req.code)).toEqual(['P1', 'PA1']);
    expect(stockReleased.map((req) => req.code)).toEqual(['T1', 'C1']);
    expect(closedOnly.map((req) => req.code)).toEqual(['X1', 'R1']);
  });
});
