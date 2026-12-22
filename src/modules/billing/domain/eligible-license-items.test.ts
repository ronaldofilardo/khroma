import { describe, expect, it } from 'vitest';
import { filterEligibleLicenseItems } from './eligible-license-items';

const SERVICE_PRODUCT = { code: 'KMS-0104', active: true, isHardware: false };
const HW_PRODUCT = { code: 'KME-0205', active: true, isHardware: true };

describe('filterEligibleLicenseItems', () => {
  it('aceita serviço compartilhado de kit quando o hardware do kit está DESLIGADO mas possui S/N', () => {
    const items = [
      { id: 'hw-1', status: 'DESLIGADO' as const, parentItemId: null, equipmentKitId: 'kit-1', serialNumber: 'SN-1', product: HW_PRODUCT },
      { id: 'svc-1', status: 'LIGADO' as const, parentItemId: null, equipmentKitId: 'kit-1', serialNumber: null, product: SERVICE_PRODUCT },
    ];

    const result = filterEligibleLicenseItems(items);

    expect(result.map((entry) => entry.id)).toEqual(['svc-1']);
  });

  it('recusa serviço compartilhado de kit quando hardware está DESLIGADO sem S/N e não é terceiro', () => {
    const items = [
      { id: 'hw-1', status: 'DESLIGADO' as const, parentItemId: null, equipmentKitId: 'kit-1', serialNumber: null, product: HW_PRODUCT },
      { id: 'svc-1', status: 'LIGADO' as const, parentItemId: null, equipmentKitId: 'kit-1', serialNumber: null, product: SERVICE_PRODUCT },
    ];

    const result = filterEligibleLicenseItems(items);

    expect(result).toEqual([]);
  });

  it('nunca inclui itens de hardware no retorno faturável mesmo quando LIGADO', () => {
    const items = [
      { id: 'hw-1', status: 'LIGADO' as const, parentItemId: null, equipmentKitId: 'kit-1', serialNumber: 'SN-1', product: HW_PRODUCT },
      { id: 'svc-1', status: 'LIGADO' as const, parentItemId: 'hw-1', equipmentKitId: 'kit-1', serialNumber: null, product: SERVICE_PRODUCT },
    ];

    const result = filterEligibleLicenseItems(items);

    expect(result.map((entry) => entry.id)).toEqual(['svc-1']);
  });

  it('mantem KMC-0101 (CRM) elegivel em conta apenas com hardware ativo em comodato', () => {
    const items = [
      { id: 'hw-led', status: 'LIGADO' as const, parentItemId: null, equipmentKitId: null, serialNumber: 'LED-1', product: { code: 'KME-0201', active: true, isHardware: true, hasComodato: true } },
      { id: 'crm-1', status: 'LIGADO' as const, parentItemId: null, equipmentKitId: null, serialNumber: null, product: { code: 'KMC-0101', active: true, isHardware: false } },
    ];

    const result = filterEligibleLicenseItems(items);

    expect(result.map((entry) => entry.id)).toEqual(['crm-1']);
  });
});
