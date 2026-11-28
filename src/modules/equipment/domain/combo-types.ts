export type ComboActionState = {
  readonly ok: boolean;
  readonly message: string;
};

export const initialComboActionState: ComboActionState = {
  ok: false,
  message: '',
};
