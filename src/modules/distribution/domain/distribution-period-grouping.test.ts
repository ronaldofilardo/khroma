import { describe, expect, it } from 'vitest';
import { groupDistributionByPeriodAndSupplier } from './distribution-period-grouping';
import { computeInvoiceDifference, type GroupableLine } from './distribution-period-grouping-types';

function makeLine(overrides: Partial<GroupableLine>): GroupableLine {
  return {
    id: 'line-1',
    actor: 'FORNECEDOR',
    role: 'SIERRA',
    actorCompanyId: 'comp-sierra',
    companyName: 'Sierra',
    actorOrgId: null,
    orgName: null,
    productCode: 'CAM-01',
    productName: 'Câmera Bullet',
    sharePercent: 30,
    amount: 500,
    status: 'PREVISTO',
    invoiceId: null,
    invoiceNumber: null,
    invoiceAmount: null,
    invoiceStatus: 'AGUARDANDO_NF',
    description: 'Sierra',
    ...overrides,
  };
}

describe('groupDistributionByPeriodAndSupplier', () => {
  it('groups multiple products of the same supplier inside one period descending', () => {
    const grouped = groupDistributionByPeriodAndSupplier([
      { period: '2026-11', lines: [makeLine({ id: 'l-old', amount: 200 })] },
      {
        period: '2026-12',
        lines: [
          makeLine({ id: 'l-1', productCode: 'CAM-01', amount: 500 }),
          makeLine({ id: 'l-2', productCode: 'SRV-01', amount: 300 }),
          makeLine({ id: 'l-3', actor: 'SUPORTE', role: 'KHROMA', actorCompanyId: null, companyName: null, amount: 400 }),
        ],
      },
    ]);

    expect(grouped.map((entry) => entry.period)).toEqual(['2026-12', '2026-11']);
    expect(grouped[0]).toMatchObject({
      suppliersTotal: 800,
      supportTotal: 400,
      groups: expect.arrayContaining([
        expect.objectContaining({ displayName: 'Sierra', lines: expect.arrayContaining([expect.objectContaining({ id: 'l-1' }), expect.objectContaining({ id: 'l-2' })]) }),
      ]),
    });
  });

  it('computes invoice divergence when NF amount differs from expected total', () => {
    expect(computeInvoiceDifference(1000, 950)).toBe(-50);
    expect(computeInvoiceDifference(1000, 1000)).toBeNull();
    expect(computeInvoiceDifference(1000, null)).toBeNull();
  });

  it('marks group stage as nf-a-validar when gestor submitted invoice', () => {
    const grouped = groupDistributionByPeriodAndSupplier([
      {
        period: '2026-12',
        lines: [
          makeLine({ actor: 'GESTOR', actorCompanyId: null, companyName: null, actorOrgId: 'org-1', orgName: 'Gestor Sul', invoiceStatus: 'NF_INFORMADA', invoiceNumber: 'NF-99', invoiceAmount: 500 }),
        ],
      },
    ]);

    expect(grouped[0]).toMatchObject({
      groups: [expect.objectContaining({ stage: 'nf-a-validar', invoiceDifference: null })],
    });
  });
});
