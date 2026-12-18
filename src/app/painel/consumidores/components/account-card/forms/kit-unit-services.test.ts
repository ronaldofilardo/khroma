import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { expandDraftUnits, type KitEquipmentDraft } from './KitEquipmentDraft';
import { buildKitConfirmationSummary } from './kit-confirmation-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';
import {
  pruneConflictingSharedServices,
  resizeUnitServiceIds,
  serializeKitMembersForSubmit,
} from './kit-unit-services';

const PRODUCTS: ProductOptionDto[] = [
  {
    id: 'hw-cam',
    code: 'KME-0205',
    name: 'Camera IP 2MP',
    isHardware: true,
    hasComodato: true,
    currentPrice: 27,
    baseServices: [{ id: 'srv-req', code: 'KMS-0104', name: 'Vigilância Colaborativa', currentPrice: 10 }],
    associatedServices: [{ id: 'srv-ana', code: 'KMS-0201', name: 'Analytics Visual', currentPrice: 15 }],
  },
  { id: 'srv-req', code: 'KMS-0104', name: 'Vigilância Colaborativa', isHardware: false, hasComodato: false, currentPrice: 10, associatedServices: [] },
  { id: 'srv-ana', code: 'KMS-0201', name: 'Analytics Visual', isHardware: false, hasComodato: false, currentPrice: 15, associatedServices: [] },
];

describe('kit-unit-services', () => {
  it('calcula preço, resumo de confirmação e serialização para 2 câmeras com opcionais distintos', () => {
    const member: KitEquipmentDraft = {
      kind: 'catalogRequest',
      productId: 'hw-cam',
      description: 'hall',
      quantity: 2,
      serviceIds: [],
      unitServiceIds: [[], ['srv-ana']],
    };
    const pricing = calculateKitPriceBreakdown(true, [member], [], PRODUCTS, 35, 24);
    const summary = buildKitConfirmationSummary({ kitName: 'Kit Hall', members: [member], sharedServiceIds: [], products: PRODUCTS, pricing });
    const serialized = serializeKitMembersForSubmit([member]);

    expect(pricing.equipmentAmount).toBe(54);
    expect(pricing.serviceAmount).toBe(35);
    expect(summary.equipments).toHaveLength(2);
    expect(summary.equipments[0]?.detail).toContain('hall #1');
    expect(summary.equipments[0]?.services).toHaveLength(1);
    expect(summary.equipments[1]?.services).toHaveLength(2);
    expect(serialized).toEqual([
      { kind: 'catalogRequest', productId: 'hw-cam', description: 'hall #1', quantity: 1, serviceIds: [] },
      { kind: 'catalogRequest', productId: 'hw-cam', description: 'hall #2', quantity: 1, serviceIds: ['srv-ana'] },
    ]);
  });

  it('sincroniza serviceIds e omite unitServiceIds quando todas as unidades têm os mesmos opcionais', () => {
    const member: KitEquipmentDraft = {
      kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 2, serviceIds: [],
      unitServiceIds: [['srv-ana'], ['srv-ana']],
    };
    const serialized = serializeKitMembersForSubmit([member]);

    expect(serialized).toEqual([
      { kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 2, serviceIds: ['srv-ana'] },
    ]);
  });

  it('preserva unidades ao redimensionar quantidade (2→3, 3→2, 2→1)', () => {
    const base: Extract<KitEquipmentDraft, { kind: 'catalogRequest' }> = {
      kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 2, serviceIds: [],
      unitServiceIds: [['srv-ana'], []],
    };
    const grown = resizeUnitServiceIds(base, 3);
    const shrunk = resizeUnitServiceIds(grown, 2);
    const single = resizeUnitServiceIds(shrunk, 1);

    expect(grown.unitServiceIds).toEqual([['srv-ana'], [], []]);
    expect(shrunk.unitServiceIds).toEqual([['srv-ana'], []]);
    expect(single).toEqual({ kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 1, serviceIds: ['srv-ana'] });
  });

  it('expande cards individuais preservando serviços por unidade sem vazar unitServiceIds', () => {
    const expanded = expandDraftUnits({
      kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 2, serviceIds: [],
      unitServiceIds: [[], ['srv-ana']],
    }, 10);

    expect(expanded).toEqual([
      { kind: 'catalogRequest', productId: 'hw-cam', description: 'hall #1', quantity: 1, serviceIds: [] },
      { kind: 'catalogRequest', productId: 'hw-cam', description: 'hall #2', quantity: 1, serviceIds: ['srv-ana'] },
    ]);
  });

  it('remove serviços compartilhados que conflitam com qualquer unidade de membro', () => {
    const pruned = pruneConflictingSharedServices(
      [{ kind: 'catalogRequest', productId: 'hw-cam', description: 'hall', quantity: 2, unitServiceIds: [[], ['srv-ana']] }],
      ['srv-ana', 'srv-other'],
    );
    expect(pruned).toEqual(['srv-other']);
  });
});
