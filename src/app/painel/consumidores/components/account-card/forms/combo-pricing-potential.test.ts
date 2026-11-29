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
];

describe('calculateComboPriceBreakdown potential recurring amount', () => {
  it('shows the potential recurring amount when a priced equipment is not activated yet', () => {
    const inactiveEquipment: ComboEquipmentDraft = {
      kind: 'catalog',
      productId: 'hardware-1',
      description: 'Equipamento de teste',
      serialNumber: 'SN-1',
      status: 'DESLIGADO',
    };
    const result = calculateComboPriceBreakdown(
      false,
      [inactiveEquipment],
      [],
      products,
      39,
    );

    expect(result).toMatchObject({
      equipmentAmount: 0,
      total: 0,
      monthlyTotal: 109,
      chargeableEquipmentCount: 0,
      potentialEquipmentCount: 1,
      hasChargeableUse: false,
    });
  });
});
