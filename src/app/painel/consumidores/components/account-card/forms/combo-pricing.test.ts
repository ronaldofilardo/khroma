import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { calculateComboPriceBreakdown } from './combo-pricing';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';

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
    id: 'hardware-2',
    code: 'HW-2',
    name: 'Câmera',
    isHardware: true,
    hasComodato: false,
    currentPrice: 30,
    associatedServices: [],
  },
  {
    id: 'service-1',
    code: 'SVC-1',
    name: 'Monitoramento',
    isHardware: false,
    hasComodato: false,
    currentPrice: 12,
    associatedServices: [],
  },
  {
    id: 'service-no-price',
    code: 'SVC-2',
    name: 'Serviço sem preço',
    isHardware: false,
    hasComodato: false,
    currentPrice: null,
    associatedServices: [],
  },
  {
    id: 'crm',
    code: 'KMS-0101',
    name: 'Licença CRM',
    isHardware: false,
    hasComodato: false,
    currentPrice: 39,
    associatedServices: [],
  },
];

const activeEquipment = (productId: string): ComboEquipmentDraft => ({
  kind: 'catalog',
  productId,
  description: 'Equipamento de teste',
  serialNumber: 'SN-1',
});

describe('calculateComboPriceBreakdown', () => {
  it('soma equipamentos e serviços ativos uma vez e inclui a licença CRM condicional', () => {
    const result = calculateComboPriceBreakdown(
      false,
      [activeEquipment('hardware-1'), activeEquipment('hardware-2')],
      ['service-1'],
      products,
      39,
    );

    expect(result).toMatchObject({
      equipmentAmount: 100,
      serviceAmount: 12,
      crmLicenseAmount: 39,
      total: 151,
      monthlyTotal: 151,
      potentialEquipmentCount: 2,
      chargeableServiceCount: 1,
      hasChargeableUse: true,
    });
  });

  it('soma só itens com preço vigente e não repete o CRM já elegível na conta', () => {
    const missingProduct: ComboEquipmentDraft = {
      kind: 'catalog',
      productId: 'missing-product',
      description: 'Equipamento sem cadastro',
      serialNumber: 'SN-2',
    };
    const result = calculateComboPriceBreakdown(
      true,
      [activeEquipment('hardware-1'), missingProduct],
      ['service-1', 'service-1', 'service-no-price'],
      products,
      39,
    );

    expect(result).toMatchObject({
      equipmentAmount: 70,
      serviceAmount: 12,
      crmLicenseAmount: 0,
      total: 82,
      monthlyTotal: 82,
      potentialEquipmentCount: 1,
      chargeableServiceCount: 1,
      hasChargeableUse: true,
    });
  });

  it('marca o total como indefinido se o CRM for necessário e não houver preço vigente', () => {
    const result = calculateComboPriceBreakdown(
      false,
      [activeEquipment('hardware-1')],
      [],
      products,
      null,
    );

    expect(result.crmLicenseAmount).toBeNull();
    expect(result.total).toBeNull();
    expect(result.monthlyTotal).toBeNull();
  });

});
