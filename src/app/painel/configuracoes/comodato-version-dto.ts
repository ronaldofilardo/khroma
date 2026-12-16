export type ComodatoVersionDto = {
  readonly id: string;
  readonly version: number;
  readonly effectiveFrom: string;
  readonly validTo: string | null;
  readonly notes: string | null;
  readonly entriesCount: number;
};
