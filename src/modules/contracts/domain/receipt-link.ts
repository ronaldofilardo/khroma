/**
 * Vínculo detectado entre um S/N recém-recebido no estoque consignado e o
 * ativo (ContractItem) que aguardava remessa. Tipo puro para a UI (R-04).
 */
export type DetectedReceiptLink = {
  readonly serialNumber: string;
  readonly itemId: string;
  readonly itemDescription: string;
  readonly productLabel: string;
  readonly accountId: string;
  readonly accountName: string;
};
