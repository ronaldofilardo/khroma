import { resolveUnitServiceLists } from './kit-unit-services';

export type KitEquipmentDraft =
  | {
      readonly kind: 'catalog';
      readonly productId: string;
      readonly description: string;
      readonly serialNumber: string;
      readonly serviceIds?: readonly string[];
    }
  | {
      readonly kind: 'catalogRequest';
      readonly productId: string;
      readonly description: string;
      readonly quantity: number;
      readonly serviceIds?: readonly string[];
      readonly unitServiceIds?: readonly (readonly string[])[];
    }
  | {
      readonly kind: 'thirdParty';
      readonly name: string;
      readonly manufacturer: string;
      readonly serialNumber: string;
      readonly installationLocation: string;
      readonly serviceIds?: readonly string[];
    };

/** Membro nasce DESLIGADO: a ligação é exclusiva do toggle (Etapa 1). */
export function createEmptyKitEquipment(): KitEquipmentDraft {
  return {
    kind: 'catalog',
    productId: '',
    description: '',
    serialNumber: '',
    serviceIds: [],
  };
}

/** Expande 1 linha de remessa (`quantity > 1`) em cards individuais editáveis na tela. */
export function expandDraftUnits(
  member: Extract<KitEquipmentDraft, { kind: 'catalogRequest' }>,
  remainingSlots: number,
): KitEquipmentDraft[] {
  const count = Math.max(1, Math.min(member.quantity, remainingSlots));
  const base = (member.description.trim() || 'Equipamento').slice(0, 194);
  const unitLists = resolveUnitServiceLists(member);
  return Array.from({ length: count }, (_, idx) => ({
    kind: 'catalogRequest',
    productId: member.productId,
    quantity: 1,
    description: `${base} #${idx + 1}`.slice(0, 200),
    serviceIds: [...(unitLists[idx] ?? [])],
  }));
}
