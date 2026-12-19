import { describe, expect, it } from 'vitest';
import { groupEquipmentsIntoMapPins } from './equipment-map-grouping';
import { deriveEntrySeverity, normalizeCepDigits, resolveEquipmentMapPoint, type CepCoordEntry, type RawMapEquipmentRow } from './equipment-map-location';

const BASE_ROW: RawMapEquipmentRow = {
  id: 'eq-1', serialNumber: 'SN-1', productCode: 'CAM-01', productName: 'Câmera',
  inventoryStatus: 'INSTALADO', effectiveActivationStatus: 'ATIVO',
  consumerAccountId: 'cli-1', consumerName: 'Cliente A', consumerCep: '01310-100',
  assignedOrgId: 'int-1', integratorName: 'Integrador X', integratorCep: '20040-002',
  distributorOrgId: 'gest-1', distributorName: 'Gestor Y', distributorCep: '30140-071',
  installationLocationId: null, installationLocationName: null,
  contractLat: null, contractLng: null, contractAccuracy: null,
  locationLat: null, locationLng: null, locationAccuracy: null,
};

const CEP_MAP = new Map<string, CepCoordEntry>([
  ['01310100', { latitude: -23.56, longitude: -46.65, city: 'São Paulo', state: 'SP' }],
  ['20040002', { latitude: -22.9, longitude: -43.18, city: 'Rio de Janeiro', state: 'RJ' }],
  ['30140071', { latitude: -19.93, longitude: -43.93, city: 'Belo Horizonte', state: 'MG' }],
]);

describe('resolveEquipmentMapPoint e normalizeCepDigits', () => {
  it('normaliza CEP de 8 dígitos e rejeita formatos inválidos', () => {
    expect(normalizeCepDigits('01310-100')).toBe('01310100');
    expect(normalizeCepDigits('1234')).toBeNull();
  });

  it('prioriza GPS do contrato sobre GPS do local e CEP', () => {
    const point = resolveEquipmentMapPoint({ ...BASE_ROW, contractLat: -23.5, contractLng: -46.6, locationLat: -22.0, locationLng: -43.0, installationLocationId: 'loc-1' }, CEP_MAP);
    expect(point).toMatchObject({ precision: 'GPS', latitude: -23.5, longitude: -46.6, pinKey: 'LOCATION:loc-1' });
  });

  it('usa GPS do local quando contrato não tem coordenadas', () => {
    const point = resolveEquipmentMapPoint({ ...BASE_ROW, locationLat: -22.0, locationLng: -43.0, installationLocationId: 'loc-2' }, CEP_MAP);
    expect(point).toMatchObject({ precision: 'GPS', latitude: -22.0, longitude: -43.0, pinKey: 'LOCATION:loc-2' });
  });

  it('usa CEP do integrador quando consignado sem cliente e CEP do gestor quando em estoque do gestor', () => {
    const intPoint = resolveEquipmentMapPoint({ ...BASE_ROW, consumerAccountId: null, consumerCep: null, inventoryStatus: 'CONSIGNADO_INTEGRADOR', effectiveActivationStatus: null }, CEP_MAP);
    const gestPoint = resolveEquipmentMapPoint({ ...BASE_ROW, consumerAccountId: null, consumerCep: null, assignedOrgId: null, inventoryStatus: 'ESTOQUE_GESTOR', effectiveActivationStatus: null }, CEP_MAP);
    expect(intPoint).toMatchObject({ pinKey: 'INTEGRATOR:int-1', locationKind: 'INTEGRATOR', precision: 'CEP_ONLY' });
    expect(gestPoint).toMatchObject({ pinKey: 'MANAGER:gest-1', locationKind: 'MANAGER', precision: 'CEP_ONLY' });
  });
});

describe('groupEquipmentsIntoMapPins e deriveEntrySeverity', () => {
  it('agrupa 2 equipamentos do mesmo cliente em 1 pino com pior severidade e conta unplotted', () => {
    const blockedRow: RawMapEquipmentRow = { ...BASE_ROW, id: 'eq-2', serialNumber: 'SN-2', effectiveActivationStatus: 'BLOQUEADO' };
    const noLocRow: RawMapEquipmentRow = { ...BASE_ROW, id: 'eq-3', consumerAccountId: null, consumerCep: null, assignedOrgId: null, distributorOrgId: null, inventoryStatus: 'EM_ESTOQUE', effectiveActivationStatus: null };
    const grouped = groupEquipmentsIntoMapPins([BASE_ROW, blockedRow, noLocRow], CEP_MAP);

    expect(grouped.plottedCount).toBe(2);
    expect(grouped.unplottedCount).toBe(1);
    expect(grouped.pins).toHaveLength(1);
    expect(grouped.pins[0]).toMatchObject({ pinKey: 'CLIENT:cli-1', severity: 'danger', totalEquipments: 2, remainingCount: 0 });
  });

  it('filtra por precisionFilter GPS excluindo pinos somente com CEP', () => {
    const gpsRow: RawMapEquipmentRow = { ...BASE_ROW, id: 'eq-gps', consumerAccountId: 'cli-2', contractLat: -23.5, contractLng: -46.6 };
    const grouped = groupEquipmentsIntoMapPins([BASE_ROW, gpsRow], CEP_MAP, 'GPS');
    expect(grouped.pins).toHaveLength(1);
    expect(grouped.pins[0]?.precision).toBe('GPS');
  });

  it('deriva severidade corretamente para pendente e trânsito', () => {
    expect(deriveEntrySeverity('INSTALADO', 'AGUARDANDO_PAGAMENTO')).toBe('pending');
    expect(deriveEntrySeverity('CONSIGNADO_INTEGRADOR', null)).toBe('transit');
  });
});
