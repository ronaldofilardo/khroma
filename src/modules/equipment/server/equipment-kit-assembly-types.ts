export type KitAssemblyInput = {
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
  readonly integratorOrgId: string;
  readonly requestId?: string;
  readonly consumerAccountId?: string;
  readonly transportInvoiceNumber?: string | null;
};
