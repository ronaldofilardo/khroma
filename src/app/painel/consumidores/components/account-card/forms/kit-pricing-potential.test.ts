import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { calculateKitPriceBreakdown } from './kit-pricing';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

const products: ProductOptionDto[] = [
  {
    id: 'hardware-1',
    code: 'HW-1',
    name: 'Totem',
    isHardware: true,
    hasComodato: false,
    currentPrice: 70,
    associatedServices: [],
  },
  {
    id: 'srv-x',
    code: 'SRV-X',
    name: 'Gravação Nuvem',
    isHardware: false,
    hasComodato: false,
    currentPrice: 25,
    associatedServices: [],
  },
  {
    id: 'srv-y',
    code: 'SRV-Y',
    name: 'Analítico LPR',
    isHardware: false,
    hasComodato: false,
    currentPrice: 40,
    associatedServices: [],
  },
  {
    id: 'crm-base',
    code: 'KMC-0101',
    name: 'CRM',
    isHardware: false,
    hasComodato: false,
    currentPrice: 29,
    associatedServices: [],
  },
];

describe('calculateKitPriceBreakdown projeção da 1ª licença', () => {
  it('projeta equipamento ainda não ativado na 1ª licença e na recorrência', () => {
    const pendingEquipment: KitEquipmentDraft = {
      kind: 'catalog',
      productId: 'hardware-1',
      description: 'Equipamento de teste',
      serialNumber: 'SN-1',
    };
    const result = calculateKitPriceBreakdown(
      false,
      [pendingEquipment],
      [],
      products,
      39,
    );

    expect(result).toMatchObject({
      equipmentAmount: 70,
      total: 109,
      monthlyTotal: 109,
      potentialEquipmentCount: 1,
      hasChargeableUse: true,
    });
  });

  it('multiplica quantidade em catalogRequest e ignora KMC-0101 nos serviços', () => {
    const pendingShipment: KitEquipmentDraft = {
      kind: 'catalogRequest',
      productId: 'hardware-1',
      description: 'Câmera sob encomenda',
      quantity: 6,
    };
    const result = calculateKitPriceBreakdown(false, [pendingShipment], ['crm-base'], products, 39);

    expect(result).toMatchObject({
      equipmentAmount: 420,
      serviceAmount: 0,
      crmLicenseAmount: 39,
      total: 459,
      potentialEquipmentCount: 6,
      pendingShipmentCount: 6,
    });
  });

  it('soma licenças individuais distintas entre Câmera 1 (X+Y) e Câmera 2 (X)', () => {
    const cam1: KitEquipmentDraft = {
      kind: 'catalog', productId: 'hardware-1', description: 'Câmera 1', serialNumber: 'SN-1', serviceIds: ['srv-x', 'srv-y'],
    };
    const cam2: KitEquipmentDraft = {
      kind: 'catalog', productId: 'hardware-1', description: 'Câmera 2', serialNumber: 'SN-2', serviceIds: ['srv-x'],
    };
    const result = calculateKitPriceBreakdown(true, [cam1, cam2], [], products, 39);

    expect(result).toMatchObject({
      equipmentAmount: 140,
      serviceAmount: 90,
      chargeableServiceCount: 3,
      total: 230,
    });
  });
});
