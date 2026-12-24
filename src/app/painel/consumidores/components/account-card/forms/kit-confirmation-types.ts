export type KitConfirmServiceLine = {
  readonly name: string;
  readonly monthlyAmount: number | null;
  readonly required?: boolean;
};

export type KitConfirmEquipmentLine = {
  readonly label: string;
  readonly detail: string;
  readonly quantity: number;
  readonly unitSupportAmount: number | null;
  readonly services: readonly KitConfirmServiceLine[];
};
