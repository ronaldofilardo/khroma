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
