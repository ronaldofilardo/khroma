export type ComboEquipmentDraft =
  | {
      readonly kind: 'catalog';
      readonly productId: string;
      readonly description: string;
      readonly serialNumber: string;
      readonly status: 'LIGADO' | 'DESLIGADO';
    }
  | {
      readonly kind: 'thirdParty';
      readonly name: string;
      readonly manufacturer: string;
      readonly serialNumber: string;
      readonly installationLocation: string;
      readonly description: string;
    };

export function createEmptyComboEquipment(): ComboEquipmentDraft {
  return {
    kind: 'catalog',
    productId: '',
    description: '',
    serialNumber: '',
    status: 'LIGADO',
  };
}
