export type ComboEquipmentDraft =
  | {
      readonly kind: 'catalog';
      readonly productId: string;
      readonly description: string;
      readonly serialNumber: string;
    }
  | {
      readonly kind: 'catalogRequest';
      readonly productId: string;
      readonly description: string;
      readonly quantity: number;
    }
  | {
      readonly kind: 'thirdParty';
      readonly name: string;
      readonly manufacturer: string;
      readonly serialNumber: string;
      readonly installationLocation: string;
      readonly description: string;
    };

/** Membro nasce DESLIGADO: a ligação é exclusiva do toggle (Etapa 1). */
export function createEmptyComboEquipment(): ComboEquipmentDraft {
  return {
    kind: 'catalog',
    productId: '',
    description: '',
    serialNumber: '',
  };
}
