export type ScannedSerialEntry = {
  readonly id: string;
  readonly serialNumber: string;
  readonly createdAt: Date;
};

export type OpenBatchCardData = {
  readonly id: string;
  readonly code: string;
  readonly status: string;
  readonly expectedQuantity: number;
  readonly supplierName: string;
  readonly productCode: string;
  readonly productName: string;
  readonly inventories: readonly ScannedSerialEntry[];
};
