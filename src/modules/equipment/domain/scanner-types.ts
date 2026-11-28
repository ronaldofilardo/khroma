export type ScannerActionState = {
  readonly ok: boolean;
  readonly message: string;
  readonly payload?: {
    readonly serialNumber: string;
    readonly registeredCount: number;
    readonly expectedQuantity: number;
    readonly isCompleted: boolean;
  };
};

export const initialScannerActionState: ScannerActionState = {
  ok: false,
  message: '',
};
