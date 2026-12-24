import { describe, expect, it, vi } from 'vitest';

vi.mock('./stock-tracking-kit-mapper', () => ({ mapStockDetailKitInfo: () => null }));
vi.mock('../domain/stock-comodato-rules', () => ({ deriveComodatoSummary: () => ({ state: 'NONE' }) }));
vi.mock('../domain/stock-license-rules', () => ({ deriveLicenseBillingSummary: () => ({ state: 'NOT_APPLICABLE' }) }));
vi.mock('../domain/stock-lifecycle-rules', () => ({
  selectCurrentContractRecord: (items: { id: string }[]) => items[0] ?? null,
  deriveStockLifecycleStage: () => 'CENTRAL_STOCK',
}));

import { mapStockSerialDetail } from './stock-tracking-detail-mapper';

const now = new Date('2026-12-01T12:00:00.000Z');

function makeEquipment(overrides: Record<string, unknown> = {}) {
  return {
    serialNumber: 'SN-1',
    productId: 'p-1',
    product: { code: 'CAM-1', name: 'Cam Pro' },
    batch: { code: 'L-1', supplierInvoiceNumber: 'NF-1', supplier: { name: 'Fornecedor A' } },
    status: 'EM_ESTOQUE',
    activationStatus: null,
    currentConsumerAccount: null,
    assignedOrg: null,
    distributorOrg: null,
    replacedBySerial: null,
    replacesSerial: null,
    comodatoLinks: [],
    movements: [],
    ...overrides,
  };
}

describe('mapStockSerialDetail extra', () => {
  it('resolve localização para consumidor, integrador, gestor e estoque central', () => {
    const empty = { orgs: [], contracts: [], charges: [] };
    expect(mapStockSerialDetail({ ...empty, equipment: makeEquipment() } as never, now).locationLabel).toBe('Estoque Central Khroma');
    expect(mapStockSerialDetail({ ...empty, equipment: makeEquipment({ distributorOrg: { name: 'Gestor' } }) } as never, now).locationLabel).toBe('Gestor: Gestor');
    expect(mapStockSerialDetail({ ...empty, equipment: makeEquipment({ assignedOrg: { name: 'Int' } }) } as never, now).locationLabel).toBe('Integrador: Int');
    expect(mapStockSerialDetail({ ...empty, equipment: makeEquipment({ currentConsumerAccount: { name: 'Cli' } }) } as never, now).locationLabel).toBe('Cliente: Cli');
  });

  it('mapeia movimentos, parcelas de comodato, histórico de contrato e cobranças', () => {
    const dto = mapStockSerialDetail(
      {
        equipment: makeEquipment({
          batch: null,
          movements: [{
            id: 'm-1', fromStatus: 'EM_ESTOQUE', toStatus: 'INSTALADO', fromOrgId: 'org-1', toOrgId: 'org-x',
            request: { requestCode: 'SOL-1' }, dispatchDocument: { documentNumber: 'NF-2' },
            reason: 'Envio', occurredAt: now,
          }],
          comodatoLinks: [{
            status: 'RESERVED',
            comodatoCharge: {
              installmentsCount: 1,
              installments: [{
                id: 'i-1', installmentNumber: 1, totalInstallments: 1, dueDate: now, amount: 50,
                status: 'ABERTA', paidAt: now, integratorReportedPaidAt: null,
              }],
            },
          }],
        }),
        orgs: [{ id: 'org-1', name: 'Org Um' }],
        contracts: [{
          id: 'ci-1', consumerAccountId: 'acc-1', consumerAccount: { name: 'Cli' }, status: 'LIGADO',
          activationStatus: 'ATIVO', addressSnapshot: 'Rua A', installedAt: now, childServices: [],
        }],
        charges: [{
          id: 'ch-1', period: '2026-12', dueDate: now, totalAmount: 99, status: 'PAGA',
          paidAt: now, boletoSentAt: now, integratorReportedPaidAt: null,
        }],
      } as never,
      now,
    );

    expect(dto.batchCode).toBeNull();
    expect(dto.supplierName).toBeNull();
    expect(dto.movements[0]).toMatchObject({ fromOrgName: 'Org Um', toOrgName: 'Khroma / Origem' });
    expect(dto.comodatoInstallments[0]?.paidAtIso).toBe(now.toISOString());
    expect(dto.locationAddress).toBe('Rua A');
    expect(dto.licenseCharges[0]?.totalAmount).toBe(99);
  });
});
