import { describe, expect, it } from 'vitest';
import { matchesEquipmentRequestSearch, matchesInventorySearch } from './request-search-rules';

const sampleRequest = {
  requestCode: 'PED-2026-00042',
  originRequest: { requestCode: 'PED-2026-00041' },
  escalatedRequests: [{ requestCode: 'PED-2026-00043' }],
  product: { code: 'TOT01', name: 'Totem com câmera' },
  requesterOrg: { name: 'Integrador Sul' },
  targetOrg: { name: 'Distribuidor SP' },
  consumerAccount: { name: 'Condomínio Solar' },
  notes: 'Urgente para portaria',
};

const sampleInventory = {
  serialNumber: 'SN-TOT-900',
  activeRequestCode: 'PED-2026-00042',
  originRequestCode: 'PED-2026-00041',
  product: { code: 'TOT01', name: 'Totem com câmera' },
  batch: { code: 'LOTE-2026-01' },
  assignedOrg: { name: 'Integrador Sul' },
  distributorOrg: { name: 'Distribuidor SP' },
  currentConsumerAccount: { name: 'Condomínio Solar' },
};

describe('request-search-rules', () => {
  it.each([
    ['PED-2026-00042', true],
    ['ped-2026-00041', true],
    ['00043', true],
    ['Integrador Sul', true],
    ['PED-2026-99999', false],
  ])('matchesEquipmentRequestSearch("%s") => %s', (query, expected) => {
    expect(matchesEquipmentRequestSearch(sampleRequest, query)).toBe(expected);
  });

  it.each([
    ['SN-TOT-900', true],
    ['PED-2026-00042', true],
    ['00041', true],
    ['LOTE-2026-01', true],
    ['PED-2026-99999', false],
  ])('matchesInventorySearch("%s") => %s', (query, expected) => {
    expect(matchesInventorySearch(sampleInventory, query)).toBe(expected);
  });
});
