import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { getAvailableCatalogOptionsForMember } from './combo-stock-availability';

const buildHardware = (id: string, code: string, serials: string[]): ProductOptionDto => ({
  id,
  code,
  name: `Equipamento ${code}`,
  isHardware: true,
  hasComodato: true,
  currentPrice: 27,
  associatedServices: [],
  availableSerials: serials.map((serialNumber) => ({ serialNumber, batchCode: 'L1' })),
});

describe('getAvailableCatalogOptionsForMember', () => {
  it('move modelo com 1 unidade para fora de estoque nos demais campos quando já selecionado sem S/N', () => {
    const products = [buildHardware('p1', 'KME-0205', ['SN-1'])];
    const members: ComboEquipmentDraft[] = [
      { kind: 'catalog', productId: 'p1', description: 'Porta 1', serialNumber: '' },
      { kind: 'catalog', productId: '', description: '', serialNumber: '' },
    ];

    const result = getAvailableCatalogOptionsForMember(products, members, 1);
    expect(result.inStock).toHaveLength(0);
    expect(result.outOfStock.map((prod) => prod.id)).toEqual(['p1']);
  });

  it('filtra apenas o serial já escolhido quando o modelo possui múltiplas unidades', () => {
    const products = [buildHardware('p1', 'KME-0205', ['SN-1', 'SN-2'])];
    const members: ComboEquipmentDraft[] = [
      { kind: 'catalog', productId: 'p1', description: 'Porta 1', serialNumber: 'SN-1' },
      { kind: 'catalog', productId: 'p1', description: 'Porta 2', serialNumber: '' },
    ];

    const result = getAvailableCatalogOptionsForMember(products, members, 1);
    expect(result.inStock).toHaveLength(1);
    expect(result.inStock[0]?.remainingCount).toBe(1);
    expect(result.inStock[0]?.remainingSerials.map((rec) => rec.serialNumber)).toEqual(['SN-2']);
  });

  it('coloca modelos sem estoque diretamente em outOfStock', () => {
    const products = [buildHardware('p2', 'TOT01', [])];
    const members: ComboEquipmentDraft[] = [
      { kind: 'catalog', productId: '', description: '', serialNumber: '' },
    ];

    const result = getAvailableCatalogOptionsForMember(products, members, 0);
    expect(result.inStock).toHaveLength(0);
    expect(result.outOfStock.map((prod) => prod.id)).toEqual(['p2']);
  });
});
