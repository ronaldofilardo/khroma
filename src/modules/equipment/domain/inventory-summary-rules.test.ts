import { describe, it, expect } from 'vitest';
import { computeInventorySummary, matchesInventoryKpiBucket } from './inventory-summary-rules';

const sampleRecords = [
  { status: 'EM_ESTOQUE', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 0 },
  { status: 'EM_TRANSITO_GESTOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 0 },
  { status: 'EM_TRANSITO_INTEGRADOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 0 },
  { status: 'ESTOQUE_GESTOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 0 },
  { status: 'CONSIGNADO_INTEGRADOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 11 },
  { status: 'INSTALADO', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 12 },
];

describe('Inventory Summary Rules', () => {
  it('computa totais de KPIs por status de custódia e comodato', () => {
    expect(computeInventorySummary(sampleRecords)).toEqual({
      total: 6,
      central: 1,
      inTransit: 2,
      distributor: 1,
      integrator: 1,
      field: 1,
      comodatoAlert: 2,
    });
  });

  it('filtra bucket COMODATO_ALERT corretamente', () => {
    expect(matchesInventoryKpiBucket({ status: 'CONSIGNADO_INTEGRADOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 11 }, 'COMODATO_ALERT')).toBe(true);
    expect(matchesInventoryKpiBucket({ status: 'CONSIGNADO_INTEGRADOR', comodatoMonthsTotal: 12, comodatoMonthsElapsed: 5 }, 'COMODATO_ALERT')).toBe(false);
    expect(matchesInventoryKpiBucket({ status: 'EM_ESTOQUE', comodatoMonthsTotal: 0, comodatoMonthsElapsed: 0 }, 'COMODATO_ALERT')).toBe(false);
  });
});
