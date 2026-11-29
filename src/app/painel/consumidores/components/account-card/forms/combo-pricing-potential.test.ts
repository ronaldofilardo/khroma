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

describe('calculateComboPriceBreakdown projeção da 1ª licença', () => {
  it('projeta equipamento ainda não ativado na 1ª licença e na recorrência', () => {
    const pendingEquipment: ComboEquipmentDraft = {
      kind: 'catalog',
      productId: 'hardware-1',
      description: 'Equipamento de teste',
      serialNumber: 'SN-1',
    };
    const result = calculateComboPriceBreakdown(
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
});
